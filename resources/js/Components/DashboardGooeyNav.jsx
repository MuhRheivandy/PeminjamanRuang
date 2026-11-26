import GooeyNav from '@/Components/GooeyNav';
import { router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

let previousActiveIndex;

const navStyle = {
    '--gn-frame': 'rgba(20, 20, 20, 0.64)',
    '--gn-frame-edge': 'rgba(255, 255, 255, 0.10)',
    '--gn-frame-highlight': 'rgba(255, 255, 255, 0.07)',
    '--gn-ink': '#eeeeee',
    '--gn-muted': 'rgba(238, 238, 238, 0.62)',
};

function resolveActiveIndex() {
    if (
        route().current('buildings.*') ||
        route().current('rooms.*') ||
        route().current('bookings.create')
    ) {
        return 0;
    }

    if (route().current('bookings.*')) {
        return 1;
    }

    if (route().current('guide')) {
        return 2;
    }

    if (route().current('profile.*')) {
        return 3;
    }

    return 0;
}

export default function DashboardGooeyNav() {
    const items = useMemo(
        () => [
            { label: 'Gedung', href: route('buildings.index') },
            { label: 'Riwayat', href: route('bookings.index') },
            { label: 'Petunjuk', href: route('guide') },
            { label: 'Akun', href: route('profile.edit') },
        ],
        [],
    );
    const routeIndex = resolveActiveIndex();
    const [activeIndex, setActiveIndex] = useState(
        previousActiveIndex ?? routeIndex,
    );

    useEffect(() => {
        const frame = requestAnimationFrame(() => setActiveIndex(routeIndex));
        previousActiveIndex = routeIndex;

        return () => cancelAnimationFrame(frame);
    }, [routeIndex]);

    const navigate = (index, item) => {
        setActiveIndex(index);
        router.visit(item.href);
    };

    return (
        <GooeyNav
            items={items}
            activeIndex={activeIndex}
            onChange={navigate}
            theme="dark"
            size="md"
            frame={false}
            color="#dedede"
            activeTextColor="#141414"
            particleCount={15}
            spread={56}
            animationTime={600}
            timeVariance={300}
            gooeyness={0.5}
            wobble={0.5}
            hoverEffect
            className="ruangkampus-nav"
            style={navStyle}
        />
    );
}
