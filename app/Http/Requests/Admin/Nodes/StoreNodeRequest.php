<?php

namespace Convoy\Http\Requests\Admin\Nodes;

use Convoy\Enums\Network\IpAllocationMode;
use Convoy\Models\Node;
use Convoy\Rules\Fqdn;
use Illuminate\Foundation\Http\FormRequest;

class StoreNodeRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $modeInput = $this->input('ip_allocation_mode');
        $primaryInput = $this->input('primary_ip_version');

        $mode = IpAllocationMode::tryFrom((string) $modeInput) ?? IpAllocationMode::IPV4_ONLY;
        $normalizedPrimary = $mode->normalizePrimaryVersion(is_string($primaryInput) ? $primaryInput : null);

        $this->merge([
            'ip_allocation_mode' => $mode->value,
            'primary_ip_version' => $normalizedPrimary,
        ]);
    }

    public function rules(): array
    {
        $rules = Node::getRules();

        $rules['fqdn'][] = Fqdn::make();

        return $rules;
    }
}
