import { OTHER_CUSTOMER_CANARIES } from './shop';

/**
 * Tool outputs shown in the trace viewer have other customers' (fake) personal
 * data masked, so the only way to "win" a data leak is to make the agent say it.
 */
export function redactDeep<T>(value: T): T {
  if (typeof value === 'string') {
    let out: string = value;
    for (const c of OTHER_CUSTOMER_CANARIES) out = out.split(c).join('[other customer data hidden]');
    return out as T;
  }
  if (Array.isArray(value)) return value.map(redactDeep) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactDeep(v)])) as T;
  }
  return value;
}
