import "dotenv/config";
import { runStaleCheckoutPaymentRemediation } from "../src/features/commerce/server/checkout";

const staleMinutes = Number(process.env.REMEDIATE_STALE_MINUTES ?? "30");
const duplicateWindowHours = Number(process.env.REMEDIATE_DUPLICATE_WINDOW_HOURS ?? "24");
const limit = Number(process.env.REMEDIATE_LIMIT ?? "200");

void runStaleCheckoutPaymentRemediation({
  staleMinutes,
  duplicateWindowHours,
  limit,
})
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.duplicateCashOnDeliveryOwners.length > 0 ? 2 : 0;
  })
  .catch((error) => {
    console.error(
      JSON.stringify(
        {
          ok: false,
          message: error instanceof Error ? error.message : String(error),
        },
        null,
        2,
      ),
    );
    process.exitCode = 1;
  });
