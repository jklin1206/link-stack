import order from '../src/components/order.json' with { type: 'json' };

export const ids: string[] = Object.values(order).flatMap((groups) => Object.values(groups).flat());
