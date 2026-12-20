import OrderPaymentValidation from "@point_of_sale/app/utils/order_payment_validation";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { patch } from "@web/core/utils/patch";

/*
 * Poslední pojistka před uložením objednávky, ať se na platební obrazovku došlo jakkoli:
 * cashback nesmí zůstat jako prodaný řádek a uložená částka musí odpovídat vrácené hotovosti.
 */
patch(OrderPaymentValidation.prototype, {
    async isOrderValid(isForceValidate) {
        if (!(await super.isOrderValid(...arguments))) {
            return false;
        }
        const error = this.order.getCashbackValidationError();
        if (error) {
            this.pos.dialog.add(AlertDialog, { title: "Cashback", body: error });
            return false;
        }
        return true;
    },
});
