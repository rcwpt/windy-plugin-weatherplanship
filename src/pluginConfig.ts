export interface ExternalPluginConfig {
    name: string;
    version: string;
    title: string;
    icon?: string;
    description: string;
    author: string;
    repository?: string;
    desktopUI?: 'rhpane' | 'embedded';
    mobileUI?: 'small' | 'fullscreen';
    addToContextmenu?: boolean;
    listenTo?: string[];
    private?: boolean;
}

const config: ExternalPluginConfig = {
    name: 'windy-plugin-weatherplanship',
    version: '1.0.0',
    title: 'WeatherPlanShip',
    icon: '⚓',
    description: 'Advanced Marine Passage Planning & Weather Routing Plugin for Windy.com by @c.wijaya.t',
    author: '@c.wijaya.t (GitHub: @rcwpt, Instagram: @c.wijaya.t)',
    repository: 'https://github.com/rcwpt/windy-plugin-weatherplanship',
    desktopUI: 'rhpane',
    mobileUI: 'small',
    addToContextmenu: true,
    listenTo: ['singleclick']
};

export default config;
