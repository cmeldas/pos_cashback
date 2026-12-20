import { PaymentScreen } from "@point_of_sale/app/screens/payment_screen/payment_screen";
import { patch } from "@web/core/utils/patch";
import { CASHBACK_ONLY_BANK_MESSAGE } from "@pos_cashback/app/models/pos_order";

patch(PaymentScreen.prototype, {
    async addNewPaymentLine(paymentMethod, args = {}) {
        if (this.currentOrder.isCashbackBlockedMethod(paymentMethod)) {
            this.notification.add(CASHBACK_ONLY_BANK_MESSAGE, { type: "warning" });
            return false;
        }
        return super.addNewPaymentLine(...arguments);
    },
});
