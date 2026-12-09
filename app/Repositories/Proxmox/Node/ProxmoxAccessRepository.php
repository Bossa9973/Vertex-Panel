<?php

namespace Convoy\Repositories\Proxmox\Node;

use Convoy\Models\Node;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Webmozart\Assert\Assert;
use Convoy\Data\Node\Access\UserData;
use Convoy\Enums\Node\Access\RealmType;
use Convoy\Data\Node\Access\CreateUserData;
use Convoy\Data\Node\Access\UserCredentialsData;
use Convoy\Repositories\Proxmox\ProxmoxRepository;

class ProxmoxAccessRepository extends ProxmoxRepository
{
    /**
     * @return Collection<int, UserData>
     */
    public function getUsers(): Collection
    {
        Assert::isInstanceOf($this->node, Node::class);

        $response = $this->getHttpClient()
            ->get('/api2/json/access/users')
            ->json();

        $users = array_map(fn ($user) => UserData::fromRaw($user), $this->getData($response));

        return collect($users);
    }

    public function createUser(CreateUserData $data): CreateUserData
    {
        Assert::isInstanceOf($this->node, Node::class);

        $payload = [
            'enable' => $data->enabled,
            'userid' => ($data->username ?? 'convoy-'.Str::random(53)).'@'.$data->realm_type->value,
            'password' => $data->password ?? Str::random(64),
            'expire' => $data->expires_at?->timestamp ?? false,
        ];

        $this->getHttpClient()
            ->post('/api2/json/access/users', $payload)
            ->json();

        return CreateUserData::from([
            'username' => explode('@', $payload['userid'])[0],
            'realm_type' => $data->realm_type,
            'password' => $payload['password'],
            'enabled' => $payload['enable'],
            'expires_at' => $data->expires_at,
        ]);
    }

    /**
     * Creates a Proxmox VE user with an explicit userid (e.g. "admin@pve").
     */
    public function createPveUser(
        string $userid,
        ?string $password = null,
        ?string $email = null,
        ?string $comment = null,
        bool $enabled = true
    ): void {
        Assert::isInstanceOf($this->node, Node::class);

        $payload = [
            'userid' => $userid,
            'enable' => $enabled ? 1 : 0,
            'expire' => 0,
        ];

        if ($password !== null && $password !== '') {
            $payload['password'] = $password;
        }

        if ($email !== null && $email !== '') {
            $payload['email'] = $email;
        }

        if ($comment !== null && $comment !== '') {
            $payload['comment'] = $comment;
        }

        $this->getHttpClient()
            ->post('/api2/json/access/users', $payload);
    }

    /**
     * Grants a Proxmox VE ACL role to a user on the given path.
     */
    public function grantAcl(string $path, string $userid, string $role, bool $propagate = true): void
    {
        Assert::isInstanceOf($this->node, Node::class);

        $this->getHttpClient()
            ->put('/api2/json/access/acl', [
                'path'      => $path,
                'users'     => $userid,
                'roles'     => $role,
                'propagate' => $propagate ? 1 : 0,
            ]);
    }

    public function deleteUserById(string $userid)
    {
        Assert::isInstanceOf($this->node, Node::class);

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'user' => $userid,
            ])
            ->delete('/api2/json/access/users/{user}')
            ->json();

        return $this->getData($response);
    }

    public function deleteUser(string $id, RealmType $realmType)
    {
        return $this->deleteUserById($id.'@'.$realmType->value);
    }

    public function createRole(string $name, string $privileges)
    {
        Assert::isInstanceOf($this->node, Node::class);

        $payload = [
            'roleid' => $name,
            'privs' => $privileges,
        ];

        $response = $this->getHttpClient()
            ->post('/api2/json/access/roles', $payload)
            ->json();

        return $this->getData($response);
    }

    public function createUserCredentials(RealmType $realmType, string $userid, string $password): UserCredentialsData
    {
        Assert::isInstanceOf($this->node, Node::class);

        $response = $this->getHttpClient(shouldAuthorize: false)
            ->post('/api2/json/access/ticket', [
                'username' => $userid,
                'password' => $password,
                'realm' => $realmType->value,
            ])
            ->json();

        return UserCredentialsData::fromRaw($this->getData($response));
    }

    /**
     * Updates or resets the password for a user on the Proxmox VE node using the Proxmox Access API.
     */
    public function updatePassword(string $userid, string $password): void
    {
        Assert::isInstanceOf($this->node, Node::class);

        $this->getHttpClient()
            ->put('/api2/json/access/password', [
                'userid'   => $userid,
                'password' => $password,
            ]);
    }
}
