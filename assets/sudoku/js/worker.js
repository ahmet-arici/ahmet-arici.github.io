import { generate, daily } from './engine.js';

self.onmessage = ({ data }) => {
  try {
    const result = data.kind === 'daily' ? daily(new Date(data.time)) : generate(data.level);
    self.postMessage({ id: data.id, result });
  } catch (error) {
    self.postMessage({ id: data.id, error: error.message });
  }
};
