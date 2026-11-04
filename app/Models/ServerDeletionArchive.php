<?php

namespace Convoy\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServerDeletionArchive extends Model
{
    use HasFactory;

    protected $table = 'server_deletion_archives';

    protected $guarded = ['id'];

    protected $casts = [
        'original_created_at' => 'datetime',
        'expires_at'          => 'datetime',
        'activity_expires_at' => 'datetime',
        'deleted_at'          => 'datetime',
        'raw_properties'      => 'array',
        'cpu'                 => 'float',
        'memory_bytes'        => 'integer',
        'disk_bytes'          => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function node(): BelongsTo
    {
        return $this->belongsTo(Node::class);
    }

    /**
     * Archive an existing Server instance before it is wiped from the database.
     */
    public static function archiveServer(Server $server, ?string $deletedByDiscordId = null, ?string $method = null): self
    {
        $user = $server->user;
        $node = $server->node;

        $template = null;
        if (!empty($server->template_uuid)) {
            $template = Template::where('uuid', $server->template_uuid)->first();
        }

        $planName = null;
        if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $m)) {
            $planName = trim($m[1]);
        }

        // Memory conversion check
        $memBytes = (int) $server->memory;
        if ($memBytes < 100000 && $memBytes > 0) {
            $memBytes = $memBytes * 1024 * 1024;
        }

        // Disk conversion check
        $diskBytes = (int) $server->disk;
        if ($diskBytes < 100000 && $diskBytes > 0) {
            $diskBytes = $diskBytes * 1024 * 1024;
        }

        return self::updateOrCreate(
            ['server_id' => $server->id],
            [
                'user_id'               => $server->user_id,
                'discord_id'            => $user?->discord_id,
                'name'                  => $server->name,
                'hostname'              => $server->hostname,
                'vmid'                  => $server->vmid,
                'node_id'               => $server->node_id,
                'node_name'             => $node?->name ?? ("Node #" . $server->node_id),
                'template_uuid'         => $server->template_uuid,
                'template_name'         => $template?->name,
                'plan_name'             => $planName,
                'plan_tier'             => $server->plan_tier ?? 'free',
                'cpu'                   => (float) $server->cpu,
                'memory_bytes'          => $memBytes,
                'disk_bytes'            => $diskBytes,
                'description'           => $server->description,
                'original_created_at'   => $server->created_at,
                'expires_at'            => $server->expires_at,
                'activity_expires_at'   => $server->activity_expires_at,
                'deleted_at'            => Carbon::now(),
                'deleted_by_discord_id' => $deletedByDiscordId,
                'deletion_method'       => $method,
                'raw_properties'        => [
                    'limits'          => $server->limits,
                    'snapshot_limit'  => $server->snapshot_limit,
                    'backup_limit'    => $server->backup_limit,
                    'bandwidth_limit' => $server->bandwidth_limit,
                ],
            ]
        );
    }
}
