export const map = {
    addLayer: () => {},
    removeLayer: () => {},
    fitBounds: () => {},
    on: () => {},
    off: () => {}
};

export const whenMapInitialized = (cb: (m: any) => void) => {
    cb(map);
};

export const bcast = {
    emit: () => {},
    fire: () => {},
    on: () => {},
    off: () => {}
};

export default {
    map,
    whenMapInitialized,
    bcast
};
