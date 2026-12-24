// Nur der Web-Export für GitHub Pages liegt in einem Unterordner.
module.exports = ({ config }) => (process.env.LUISA_WEB === '1' ? { ...config, experiments: { ...config.experiments, baseUrl: '/luisa-focus/app' } } : config);
