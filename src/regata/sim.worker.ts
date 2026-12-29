import { simulate } from './race';
self.onmessage = ({ data }) => {
  try {
    self.postMessage({ race: simulate(data) });
  } catch {
    self.postMessage({ error: true });
  }
};
