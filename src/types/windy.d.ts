declare module '@windy/map' {
    export const map: any;
    export const whenMapInitialized: (callback: (map: any) => void) => void;
    export const layerOrder: any;
    export const setTileLayerLoader: (id: string, loading: boolean) => void;
    const defaultExport: any;
    export default defaultExport;
}

declare module '@windy/broadcast' {
    export const bcast: {
        emit: (event: string, ...args: any[]) => void;
        fire: (event: string, ...args: any[]) => void;
        on: (event: string, callback: (...args: any[]) => void) => void;
        off: (event: string, callback: (...args: any[]) => void) => void;
    };
    const defaultExport: typeof bcast;
    export default defaultExport;
}

declare module '@windy/fetch' {
    export function getPointForecastData(
        model: string,
        params: { lat: number; lon: number; step?: number }
    ): Promise<any>;
}
