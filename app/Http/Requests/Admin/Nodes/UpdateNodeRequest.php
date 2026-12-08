<?php

namespace Convoy\Http\Requests\Admin\Nodes;

use Convoy\Enums\Network\IpAllocationMode;
use Convoy\Http\Requests\BaseApiRequest;
use Convoy\Models\Node;
use Illuminate\Support\Arr;
use Illuminate\Validation\Validator;

class UpdateNodeRequest extends BaseApiRequest
{
    protected function prepareForValidation(): void
    {
        if (!$this->has('ip_allocation_mode') && !$this->has('primary_ip_version')) {
            return;
        }

        /** @var Node|null $node */
        $node = $this->parameter('node', Node::class);

        $modeInput = $this->input('ip_allocation_mode', $node?->ip_allocation_mode ?? IpAllocationMode::IPV4_ONLY->value);
        $primaryInput = $this->input('primary_ip_version', $node?->primary_ip_version ?? 'ipv4');

        $mode = IpAllocationMode::tryFrom((string) $modeInput);
        if ($mode !== null) {
            $this->merge([
                'ip_allocation_mode' => $mode->value,
                'primary_ip_version' => $mode->normalizePrimaryVersion(is_string($primaryInput) ? $primaryInput : null),
            ]);
        }
    }

    public function rules(): array
    {
        $rules = Node::getRulesForUpdate($this->parameter('node', Node::class));

        return [
            ...Arr::except($rules, ['token_id', 'secret']),
            'token_id' => 'sometimes|string|max:191',
            'secret' => 'sometimes|string|max:191',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $node = $this->parameter('node', Node::class);
            // multiply memory by memory_overallocate (which indicates how much you can go over) percentage
            $memory = intval($this->input('memory')) * ((intval(
                            $this->input('memory_overallocate'),
                        ) / 100) + 1);
            $disk = intval($this->input('disk')) * ((intval(
                            $this->input('disk_overallocate'),
                        ) / 100) + 1);

            if ($memory < $node->memory_allocated) {
                $validator->errors()->add(
                    'memory', 'The memory value is lower than what\'s allocated.',
                );
            }

            if ($disk < $node->disk_allocated) {
                $validator->errors()->add(
                    'disk', 'The disk value is lower than what\'s allocated.',
                );
            }
        });
    }
}
