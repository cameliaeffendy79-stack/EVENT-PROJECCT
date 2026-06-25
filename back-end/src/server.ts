import app from "./app";
import { startTransactionCronJob } from "./cron/pointExpiration.cron";


const PORT = 5000;

startTransactionCronJob();



app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});