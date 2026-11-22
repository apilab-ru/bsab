export default {
   displayName: 'ui-kit',
   preset: '../../jest.preset.js',
   transform: {
      '^(?!.*\\.(js|jsx|ts|tsx|css|json)$)': '@nrwl/react/plugins/jest',
      '^.+\\.[tj]sx?$': ['babel-jest', { presets: ['@nrwl/react/babel'] }],
   },
   // three.js examples are ES modules. Jest must transform them.
   transformIgnorePatterns: ['/node_modules/(?!three/examples/jsm/)'],
   moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
   coverageDirectory: '../../coverage/libs/ui-kit',
};
