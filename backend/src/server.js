import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number.parseInt(process.env.PORT || '3001', 10);
const app = createApp();

app.listen(PORT, () => {
  console.log(`Let's Jam backend listening on port ${PORT}`);
});
