export function applicationReferenceFor(id: string) {
    return `OLFI-${id.replace(/-/g, '').slice(0, 9).toUpperCase()}`;
}
