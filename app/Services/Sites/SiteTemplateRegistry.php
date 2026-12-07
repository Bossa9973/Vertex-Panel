<?php

namespace Convoy\Services\Sites;

use Convoy\Models\SiteTemplatePreset;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class SiteTemplateRegistry
{
    private function templatesRoot(): string
    {
        return base_path('site-renderer/templates');
    }

    /**
     * Load all registered templates with their schemas, defaults, and active DB presets.
     *
     * @return array<int, array<string, mixed>>
     */
    public function all(): array
    {
        $registryFile = $this->templatesRoot() . '/registry.json';
        if (!is_file($registryFile)) {
            throw new RuntimeException('Site template registry file not found.');
        }

        $manifest = json_decode((string) file_get_contents($registryFile), true);
        $entries = $manifest['templates'] ?? [];

        $presetsByTemplate = collect();
        try {
            $presetsByTemplate = SiteTemplatePreset::where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->groupBy('template_id');
        } catch (\Throwable) {
            // Table may not be migrated yet in early boot/test contexts.
        }

        $result = [];
        foreach ($entries as $entry) {
            $id = (string) ($entry['id'] ?? '');
            if ($id === '') {
                continue;
            }

            $schemaPath = $this->templatesRoot() . '/' . ltrim((string) ($entry['schemaPath'] ?? ''), '/');
            $defaultsPath = $this->templatesRoot() . '/' . ltrim((string) ($entry['defaultsPath'] ?? ''), '/');

            if (!is_file($schemaPath) || !is_file($defaultsPath)) {
                continue;
            }

            $schema = json_decode((string) file_get_contents($schemaPath), true);
            $defaults = json_decode((string) file_get_contents($defaultsPath), true);

            $presets = ($presetsByTemplate->get($id) ?? collect())->map(function (SiteTemplatePreset $p) use ($defaults) {
                return [
                    'id'          => $p->slug,
                    'name'        => $p->name,
                    'description' => $p->description,
                    'thumbnail'   => $p->thumbnail_url,
                    'config'      => array_replace_recursive($defaults ?? [], $p->config ?? []),
                ];
            })->values()->all();

            $result[] = [
                'id'          => $id,
                'name'        => $entry['name'] ?? ($schema['name'] ?? $id),
                'category'    => $entry['category'] ?? ($schema['category'] ?? 'General'),
                'description' => $entry['description'] ?? ($schema['description'] ?? ''),
                'badge'       => $entry['badge'] ?? ($schema['badge'] ?? null),
                'schema'      => $schema,
                'defaults'    => $defaults,
                'presets'     => $presets,
            ];
        }

        return $result;
    }

    /**
     * Find a single template definition by ID.
     *
     * @return array<string, mixed>|null
     */
    public function find(string $templateId): ?array
    {
        foreach ($this->all() as $tpl) {
            if ($tpl['id'] === $templateId) {
                return $tpl;
            }
        }
        return null;
    }

    /**
     * Resolve initial JSON config for a template + optional preset slug.
     *
     * @return array<string, mixed>
     */
    public function resolveInitialConfig(string $templateId, ?string $presetSlug = null): array
    {
        $tpl = $this->find($templateId);
        if (!$tpl) {
            throw ValidationException::withMessages([
                'template_id' => ['Selected template does not exist.'],
            ]);
        }

        $defaults = $tpl['defaults'] ?? [];
        if ($presetSlug) {
            foreach ($tpl['presets'] as $preset) {
                if ($preset['id'] === $presetSlug) {
                    return $this->sanitizeConfig($templateId, $preset['config']);
                }
            }
        }

        return $this->sanitizeConfig($templateId, $defaults);
    }

    /**
     * Strictly validate and sanitize user JSON strictly against the template's schema.json.
     * Unlisted keys are dropped so users cannot inject arbitrary structure or unsafe scripts.
     *
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function sanitizeConfig(string $templateId, array $input): array
    {
        $tpl = $this->find($templateId);
        if (!$tpl) {
            throw ValidationException::withMessages([
                'template_id' => ['Selected template does not exist.'],
            ]);
        }

        $schema = $tpl['schema'] ?? [];
        $defaults = $tpl['defaults'] ?? [];
        $fields = $schema['fields'] ?? [];

        $errors = [];
        $clean = [];

        foreach ($fields as $field) {
            $key = (string) ($field['key'] ?? '');
            if ($key === '') {
                continue;
            }

            $rawVal = Arr::get($input, $key, Arr::get($defaults, $key));
            $sanitized = $this->sanitizeFieldValue($field, $rawVal, $key, $errors);
            Arr::set($clean, $key, $sanitized);
        }

        if (!empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        return $clean;
    }

    /**
     * @param array<string, mixed> $field
     * @param array<string, array<int, string>> $errors
     */
    private function sanitizeFieldValue(array $field, mixed $value, string $path, array &$errors): mixed
    {
        $type = (string) ($field['type'] ?? 'text');
        $required = !empty($field['required']);
        $maxLen = isset($field['maxLength']) ? (int) $field['maxLength'] : 500;
        $label = (string) ($field['label'] ?? $path);

        switch ($type) {
            case 'text':
            case 'textarea':
                $str = is_scalar($value) ? trim((string) $value) : '';
                if ($required && $str === '') {
                    $errors[$path][] = "{$label} is required.";
                    return '';
                }
                return mb_substr($str, 0, $maxLen);

            case 'color':
                $str = is_string($value) ? trim($value) : '#3b82f6';
                if (!preg_match('/^#[0-9a-fA-F]{6}$/', $str)) {
                    $errors[$path][] = "{$label} must be a valid 6-digit hex color (e.g. #3b82f6).";
                    return '#3b82f6';
                }
                return strtolower($str);

            case 'boolean':
                return (bool) $value;

            case 'select':
                $allowed = collect($field['options'] ?? [])->pluck('value')->all();
                $str = is_scalar($value) ? (string) $value : ($allowed[0] ?? '');
                if (!empty($allowed) && !in_array($str, $allowed, true)) {
                    return $allowed[0];
                }
                return $str;

            case 'url':
            case 'image':
                $str = is_string($value) ? trim($value) : '';
                if ($str === '') {
                    if ($required) {
                        $errors[$path][] = "{$label} is required.";
                    }
                    return '';
                }
                if ($type === 'url' && str_starts_with($str, '#')) {
                    return mb_substr($str, 0, 120);
                }
                if ($type === 'url' && str_starts_with(strtolower($str), 'mailto:')) {
                    return mb_substr($str, 0, 200);
                }
                $parsed = parse_url($str);
                $scheme = strtolower((string) ($parsed['scheme'] ?? ''));
                if (!in_array($scheme, ['http', 'https'], true) || empty($parsed['host'])) {
                    $errors[$path][] = "{$label} must be a valid http(s) URL.";
                    return '';
                }
                return mb_substr($str, 0, 1024);

            case 'string_list':
                if (!is_array($value)) {
                    return [];
                }
                $maxItems = (int) ($field['maxItems'] ?? 10);
                $itemMaxLen = (int) ($field['maxLength'] ?? 100);
                $out = [];
                foreach (array_slice($value, 0, $maxItems) as $item) {
                    $s = is_scalar($item) ? trim((string) $item) : '';
                    if ($s !== '') {
                        $out[] = mb_substr($s, 0, $itemMaxLen);
                    }
                }
                return $out;

            case 'list':
                if (!is_array($value)) {
                    $value = [];
                }
                $minItems = (int) ($field['minItems'] ?? 0);
                $maxItems = (int) ($field['maxItems'] ?? 20);
                $itemFields = $field['itemFields'] ?? [];

                $items = array_values(array_slice($value, 0, $maxItems));
                if (count($items) < $minItems) {
                    $errors[$path][] = "{$label} requires at least {$minItems} item(s).";
                }

                $sanitizedList = [];
                foreach ($items as $idx => $itemRow) {
                    if (!is_array($itemRow)) {
                        continue;
                    }
                    $cleanRow = [];
                    foreach ($itemFields as $subField) {
                        $subKey = (string) ($subField['key'] ?? '');
                        if ($subKey === '') {
                            continue;
                        }
                        $cleanRow[$subKey] = $this->sanitizeFieldValue(
                            $subField,
                            $itemRow[$subKey] ?? null,
                            "{$path}.{$idx}.{$subKey}",
                            $errors,
                        );
                    }
                    $sanitizedList[] = $cleanRow;
                }
                return $sanitizedList;

            default:
                return is_scalar($value) ? mb_substr((string) $value, 0, $maxLen) : '';
        }
    }
}
