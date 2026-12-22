<?php

namespace Convoy\Http\Controllers\Base;

use Illuminate\Http\Request;
use Illuminate\View\View;
use Convoy\Http\Controllers\Controller;
use Convoy\Services\Rewards\RewardService;
use Convoy\Support\PageVisibility;
use Illuminate\View\Factory as ViewFactory;

class IndexController extends Controller
{
    /**
     * IndexController constructor.
     */
    public function __construct(
        protected ViewFactory $view,
        protected RewardService $rewards
    ) {
    }

    /**
     * Returns listing of user's servers.
     */
    public function index(Request $request): View
    {
        $initialWheelStatus = null;
        $user = $request->user();
        if ($user && $request->is('rewards')) {
            try {
                if ($user->root_admin || !PageVisibility::isHidden('rewards')) {
                    $initialWheelStatus = $this->rewards->getWheelStatus($user);
                }
            } catch (\Throwable $e) {
                $initialWheelStatus = $this->rewards->buildSafeFallbackWheelStatus($user, $e->getMessage());
            }
        }

        return $this->view->make('app', [
            'siteConfiguration' => [
                'version' => config('app.version'),
                'pageVisibility' => PageVisibility::all(),
            ],
            'initialWheelStatus' => $initialWheelStatus,
        ]);
    }
}
