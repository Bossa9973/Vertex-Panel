<?php

namespace Convoy\Http\Controllers\Admin\Nodes;

use Convoy\Http\Controllers\ApiController;
use Convoy\Http\Requests\Admin\Nodes\TemplateGroups\TemplateGroupRequest;
use Convoy\Http\Requests\Admin\Nodes\TemplateGroups\UpdateGroupOrderRequest;
use Convoy\Models\Node;
use Convoy\Models\Template;
use Convoy\Models\TemplateGroup;
use Convoy\Transformers\Admin\TemplateGroupTransformer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\QueryBuilder\QueryBuilder;

class TemplateGroupController extends ApiController
{
    public function index(Node $node)
    {
        $templateGroups = QueryBuilder::for(TemplateGroup::query())
                                      ->where('template_groups.node_id', $node->id)
                                      ->defaultSort('order_column')
                                      ->with(['templates' => function ($query) {
                                          $query->orderBy('order_column');
                                      }])
                                      ->allowedFilters(['name'])
                                      ->get();

        return fractal($templateGroups, new TemplateGroupTransformer())->parseIncludes(['templates'],
        )->respond();
    }

    public function updateOrder(UpdateGroupOrderRequest $request, Node $node)
    {
        TemplateGroup::setNewOrder($request->order);

        return fractal(
            $node->templateGroups()->with('templates')->ordered()->get(),
            new TemplateGroupTransformer(),
        )->parseIncludes(['templates'])->respond();
    }

    public function store(TemplateGroupRequest $request, Node $node)
    {
        $templateGroup = TemplateGroup::create(
            array_merge($request->validated(), [
                'node_id' => $node->id,
            ]),
        );

        return fractal($templateGroup, new TemplateGroupTransformer())->respond();
    }

    public function update(TemplateGroupRequest $request, Node $node, TemplateGroup $templateGroup)
    {
        $templateGroup->update($request->validated());

        return fractal($templateGroup, new TemplateGroupTransformer())->respond();
    }

    public function destroy(Node $node, TemplateGroup $templateGroup)
    {
        $templateGroup->delete();

        return $this->returnNoContent();
    }

    /**
     * Copy templates and groups from one node to another.
     */
    public function copyTemplates(Request $request, Node $node)
    {
        $request->validate([
            'source_node_id' => 'required|integer|exists:nodes,id',
            'mode'           => 'sometimes|string|in:merge,replace',
            'group_ids'      => 'sometimes|nullable|array',
            'group_ids.*'    => 'integer',
        ]);

        $sourceNodeId = (int) $request->input('source_node_id');
        if ($sourceNodeId === $node->id) {
            return response()->json([
                'errors' => [
                    [
                        'code'   => 'InvalidSourceNodeException',
                        'status' => '422',
                        'detail' => 'Cannot copy templates from a node to itself.',
                    ],
                ],
            ], 422);
        }

        $sourceNode = Node::findOrFail($sourceNodeId);
        $mode = $request->input('mode', 'merge');
        $selectedGroupIds = $request->input('group_ids');

        $sourceGroupsQuery = $sourceNode->templateGroups()
            ->with(['templates' => function ($q) {
                $q->orderBy('order_column');
            }])
            ->orderBy('order_column');

        if (!empty($selectedGroupIds)) {
            $sourceGroupsQuery->whereIn('id', $selectedGroupIds);
        }

        $sourceGroups = $sourceGroupsQuery->get();

        if ($sourceGroups->isEmpty()) {
            return response()->json([
                'errors' => [
                    [
                        'code'   => 'NoTemplatesFoundException',
                        'status' => '400',
                        'detail' => "Source node {$sourceNode->name} does not have any templates to copy.",
                    ],
                ],
            ], 400);
        }

        DB::transaction(function () use ($node, $sourceGroups, $mode) {
            if ($mode === 'replace') {
                $node->templateGroups()->delete();
            }

            foreach ($sourceGroups as $sourceGroup) {
                $targetGroup = null;
                if ($mode === 'merge') {
                    $targetGroup = $node->templateGroups()->where('name', $sourceGroup->name)->first();
                }

                if (!$targetGroup) {
                    $targetGroup = TemplateGroup::create([
                        'node_id'      => $node->id,
                        'name'         => $sourceGroup->name,
                        'hidden'       => $sourceGroup->hidden,
                        'order_column' => $sourceGroup->order_column,
                    ]);
                }

                foreach ($sourceGroup->templates as $sourceTemplate) {
                    if ($mode === 'merge') {
                        $existing = $targetGroup->templates()
                            ->where('vmid', $sourceTemplate->vmid)
                            ->first();

                        if ($existing) {
                            $existing->update([
                                'name'   => $sourceTemplate->name,
                                'hidden' => $sourceTemplate->hidden,
                            ]);
                            continue;
                        }
                    }

                    Template::create([
                        'template_group_id' => $targetGroup->id,
                        'name'              => $sourceTemplate->name,
                        'vmid'              => $sourceTemplate->vmid,
                        'hidden'            => $sourceTemplate->hidden,
                        'order_column'      => $sourceTemplate->order_column,
                    ]);
                }
            }
        });

        \Convoy\Facades\Activity::event('node:copy-templates')
            ->subject($node)
            ->property([
                'source_node_id'   => $sourceNode->id,
                'source_node_name' => $sourceNode->name,
                'target_node_id'   => $node->id,
                'target_node_name' => $node->name,
                'mode'             => $mode,
            ])
            ->log("Copied templates from node {$sourceNode->name} to {$node->name}");

        return fractal(
            $node->templateGroups()->with('templates')->ordered()->get(),
            new TemplateGroupTransformer(),
        )->parseIncludes(['templates'])->respond();
    }
}
