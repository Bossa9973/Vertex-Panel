<?php

namespace Convoy\Http\Controllers\Admin\Nodes;

use Convoy\Http\Controllers\ApiController;
use Convoy\Http\Requests\Admin\Nodes\Templates\TemplateRequest;
use Convoy\Http\Requests\Admin\Nodes\Templates\UpdateTemplateOrderRequest;
use Convoy\Models\Node;
use Convoy\Models\Template;
use Convoy\Models\TemplateGroup;
use Convoy\Transformers\Admin\TemplateTransformer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\QueryBuilder\QueryBuilder;

class TemplateController extends ApiController
{
    public function index(Node $node, TemplateGroup $templateGroup)
    {
        $templates = QueryBuilder::for(Template::query())
                                 ->where('templates.template_group_id', $templateGroup->id)
                                 ->defaultSort('order_column')
                                 ->get();

        return fractal($templates, new TemplateTransformer())->respond();
    }

    public function store(TemplateRequest $request, Node $node, TemplateGroup $templateGroup)
    {
        $template = Template::create(
            array_merge($request->validated(), [
                'node_id' => $node->id,
                'template_group_id' => $templateGroup->id,
            ]),
        );

        return fractal($template, new TemplateTransformer())->respond();
    }

    public function bulkCreate(Request $request, Node $node, TemplateGroup $templateGroup)
    {
        $request->validate([
            'templates'          => 'required|array|min:1',
            'templates.*.name'   => 'required|string|max:40',
            'templates.*.vmid'   => 'required|numeric|min:100|max:999999999',
            'templates.*.hidden' => 'sometimes|boolean',
        ]);

        $created = [];
        DB::transaction(function () use ($request, $templateGroup, &$created) {
            foreach ($request->input('templates') as $item) {
                $created[] = Template::create([
                    'template_group_id' => $templateGroup->id,
                    'name'              => $item['name'],
                    'vmid'              => $item['vmid'],
                    'hidden'            => $item['hidden'] ?? false,
                ]);
            }
        });

        return fractal($created, new TemplateTransformer())->respond();
    }

    public function update(
        TemplateRequest $request, Node $node, TemplateGroup $templateGroup, Template $template,
    )
    {
        $template->update($request->validated());

        return fractal($template, new TemplateTransformer())->respond();
    }

    public function destroy(Node $node, TemplateGroup $templateGroup, Template $template)
    {
        $template->delete();

        return $this->returnNoContent();
    }

    public function updateOrder(
        UpdateTemplateOrderRequest $request, Node $node, TemplateGroup $templateGroup,
    )
    {
        Template::setNewOrder($request->order);

        return fractal(
            $templateGroup->templates()->ordered()->get(), new TemplateTransformer(),
        )->respond();
    }
}
