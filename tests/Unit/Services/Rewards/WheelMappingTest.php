<?php

use Convoy\Services\Rewards\RewardService;

it('maps every prize in wheel.slices and tier_extras to its own matching wedge among 16 wedges', function () {
    $wheel = config('rewards.wheel');
    $slices = $wheel['slices'];
    $tierExtras = $wheel['tier_extras'] ?? [];

    expect($slices)->toHaveCount(16);

    $slicesByIndex = [];
    foreach ($slices as $pos => $slice) {
        expect($slice['index'])->toBe($pos);
        $slicesByIndex[$slice['index']] = $slice;
    }

    // Verify contiguous 0..15 indices
    expect(array_keys($slicesByIndex))->toBe(range(0, 15));

    // Verify no two adjacent wedges share the same rarity and mythic jackpot stands alone
    $mythicCount = 0;
    for ($i = 0; $i < 16; $i++) {
        $curr = $slicesByIndex[$i];
        $next = $slicesByIndex[($i + 1) % 16];
        expect($curr['rarity'])->not->toBe($next['rarity']);
        if ($curr['rarity'] === 'mythic') {
            $mythicCount++;
        }
    }
    expect($mythicCount)->toBe(1);

    // Every weighted slice maps to itself with matching key & label
    $awardedKeysBySlice = [];
    foreach ($slices as $slice) {
        if ((int) ($slice['weight_in_tier'] ?? 0) <= 0) {
            continue;
        }
        $idx = (int) $slice['index'];
        expect($slicesByIndex)->toHaveKey($idx);
        expect($slicesByIndex[$idx]['key'])->toBe($slice['key']);
        expect($slicesByIndex[$idx]['label'])->toBe($slice['label']);
        expect($awardedKeysBySlice)->not->toHaveKey($idx);
        $awardedKeysBySlice[$idx] = $slice['key'];
    }

    // Every tier_extra maps to a valid dedicated wedge in 0..15 with matching key & label
    foreach ($tierExtras as $rarity => $extras) {
        foreach ($extras as $extra) {
            $idx = (int) ($extra['slice_index'] ?? -1);
            expect($idx)->toBeGreaterThanOrEqual(0)->toBeLessThan(16);
            expect($slicesByIndex)->toHaveKey($idx);

            $wedge = $slicesByIndex[$idx];
            expect($wedge['key'])->toBe($extra['key']);
            expect($wedge['label'])->toBe($extra['label']);
            expect($wedge['rarity'])->toBe($rarity);
            expect($awardedKeysBySlice)->not->toHaveKey($idx);
            $awardedKeysBySlice[$idx] = $extra['key'];
        }
    }

    // All 16 wedges are covered 1:1 by the 16 rollable prizes
    expect($awardedKeysBySlice)->toHaveCount(16);
});

it('preserves exact rollWheelPrize tier and in-tier prize weight distribution', function () {
    $wheel = config('rewards.wheel');

    // Exact tier weights in basis points (must total 10,000 and stay unchanged)
    $expectedTierWeights = [
        'common' => 6500,
        'uncommon' => 2150,
        'rare' => 920,
        'epic' => 325,
        'legendary' => 100,
        'mythic' => 5,
    ];
    expect($wheel['tier_weights_bps'])->toBe($expectedTierWeights);
    expect(array_sum($wheel['tier_weights_bps']))->toBe(10000);

    // Exact in-tier prize weights (unchanged from original 12-slice + 4 tier_extras economy)
    $expectedInTier = [
        'common' => ['bolts_25' => 35, 'bolts_50' => 30, 'bolts_75' => 20, 'bolts_100' => 15],
        'uncommon' => ['bolts_150' => 45, 'lucky_crate_small' => 25, 'bolts_250' => 30],
        'rare' => ['two_x_token' => 35, 'wheel_recharge' => 35, 'vps_days_3' => 30],
        'epic' => ['vps_voucher_15' => 40, 'vps_voucher_20' => 30, 'site_slot_1' => 30],
        'legendary' => ['bolts_1000' => 65, 'vps_nano_pass' => 35],
        'mythic' => ['bolts_8000' => 100],
    ];

    foreach ($expectedInTier as $rarity => $expectedMap) {
        $actualMap = [];
        foreach ($wheel['slices'] as $slice) {
            if ($slice['rarity'] === $rarity && (int) ($slice['weight_in_tier'] ?? 0) > 0) {
                $actualMap[$slice['key']] = (int) $slice['weight_in_tier'];
            }
        }
        foreach (($wheel['tier_extras'][$rarity] ?? []) as $extra) {
            if ((int) ($extra['weight_in_tier'] ?? 0) > 0) {
                $actualMap[$extra['key']] = (int) $extra['weight_in_tier'];
            }
        }
        ksort($actualMap);
        ksort($expectedMap);
        expect($actualMap)->toBe($expectedMap);
    }

    // Empirical rollWheelPrize verification across forced rarities and full rolls
    $service = app(RewardService::class);
    $slicesByIndex = [];
    foreach ($wheel['slices'] as $s) {
        $slicesByIndex[$s['index']] = $s;
    }

    foreach (array_keys($expectedInTier) as $rarity) {
        $counts = [];
        $trials = 2000;
        for ($i = 0; $i < $trials; $i++) {
            $rolled = $service->rollWheelPrize($rarity);
            expect($rolled['rarity'])->toBe($rarity);
            expect($slicesByIndex)->toHaveKey($rolled['slice_index']);
            expect($slicesByIndex[$rolled['slice_index']]['key'])->toBe($rolled['key']);
            $counts[$rolled['key']] = ($counts[$rolled['key']] ?? 0) + 1;
        }
        foreach ($expectedInTier[$rarity] as $key => $weight) {
            $expectedProb = $weight / 100.0;
            $observedProb = ($counts[$key] ?? 0) / $trials;
            // Within 5 percentage points for 2,000 trials (>4.5 sigma margin)
            expect(abs($observedProb - $expectedProb))->toBeLessThan(0.05);
        }
    }
});
