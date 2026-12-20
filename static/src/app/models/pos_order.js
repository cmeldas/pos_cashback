import { PosOrder } from "@point_of_sale/app/models/pos_order";
import { formatCurrency } from "@web/core/currency";
import { patch } from "@web/core/utils/patch";

export const CASHBACK_ONLY_BANK_MESSAGE = "Cashback jde jen s platbou QR nebo kartou.";

/*
 * Cashback: řádek Cashback slouží jen k zadání. Při placení ho pokladna z objednávky odebere
 * a částku si uloží do `cashback_amount`; platba QR kódem nebo kartou pak zní na nákup + cashback
 * a rozdíl se vrátí v hotovosti. Objednávka má celkem jen nákup.
 */
patch(PosOrder.prototype, {
    /** Řádky, kterými obsluha zadala cashback. */
    getCashbackLines() {
        return this.lines.filter((line) => line.product_id?.product_tmpl_id?.pos_is_cashback);
    },

    /** Cashback se vydává jen k platbě QR kódem nebo kartou, ne k hotovosti ani na účet zákazníka. */
    isCashbackBlockedMethod(paymentMethod) {
        return this.cashback_amount > 0 && paymentMethod.type !== "bank";
    },

    /**
     * Výchozí částka platby QR kódem nebo kartou je nákup + cashback. Jakmile je zaplaceno víc
     * než nákup (něco se vrací), cashback už v platbách je a podruhé se nepřičítá.
     */
    getDefaultAmountDueToPayIn(paymentMethod) {
        const amount = super.getDefaultAmountDueToPayIn(...arguments);
        if (
            this.cashback_amount > 0 &&
            paymentMethod.type === "bank" &&
            this.currency.isZero(this.change)
        ) {
            return this.currency.round(amount + this.cashback_amount);
        }
        return amount;
    },

    get remainingDueLabel() {
        if (this.cashback_amount > 0 && !this.hasRemainingDue) {
            return "Cashback – vydej hotově";
        }
        return super.remainingDueLabel;
    },

    /** Pojistka pro cesty mimo tlačítko platební metody (číslice na klávesnici, rychlá platba). */
    addPaymentline(paymentMethod, args = {}) {
        if (this.isCashbackBlockedMethod(paymentMethod)) {
            return { status: false, data: CASHBACK_ONLY_BANK_MESSAGE, size: "sm" };
        }
        const result = super.addPaymentline(...arguments);
        if (result.status) {
            // Pro jaký cashback částka platby vznikla, viz removeOutdatedCashbackPayments.
            result.data.uiState.cashbackAmount = this.cashback_amount || 0;
        }
        return result;
    },

    /**
     * Rozdělaná platba QR kódem nebo kartou (ještě nepřijatá) zní na nákup + cashback z doby,
     * kdy vznikla. Když obsluha po návratu na produkty cashback změní nebo smaže, stará částka
     * už neplatí a zákazník by podle ní zaplatil jinak, než chce. Takové platby se zahodí;
     * obsluha zvolí platební metodu znovu a dostane správnou částku.
     */
    removeOutdatedCashbackPayments() {
        const cashback = this.cashback_amount || 0;
        for (const payment of [...this.payment_ids]) {
            const created = payment.uiState?.cashbackAmount || 0;
            if (
                payment.payment_method_id.type === "bank" &&
                ["pending", "retry"].includes(payment.getPaymentStatus()) &&
                !this.currency.isZero(created - cashback)
            ) {
                this.removePaymentline(payment);
            }
        }
    },

    /** Kolik hotovosti má obsluha vydat k objednávce s cashbackem (vrácené peníze); 0 bez cashbacku. */
    getCashbackToHandOut() {
        if (!(this.cashback_amount > 0)) {
            return 0;
        }
        return Math.abs(this.change) || this.cashback_amount;
    },

    /**
     * Proč objednávku nejde dokončit kvůli cashbacku; prázdný text, když je v pořádku.
     * Hlídá, aby cashback nikdy nezůstal jako prodaný řádek a aby uložená částka cashbacku
     * odpovídala hotovosti, která se opravdu vrací.
     */
    getCashbackValidationError() {
        if (this.getCashbackLines().length) {
            return "V objednávce zůstal řádek Cashback. Vraťte se na produkty a zvolte tlačítko Platba, cashback se pak vydá jako hotovost.";
        }
        if (!(this.cashback_amount > 0)) {
            return "";
        }
        const otherPayment = this.payment_ids.some(
            (payment) =>
                !payment.is_change &&
                payment.isDone() &&
                payment.payment_method_id.type !== "bank" &&
                !this.currency.isZero(payment.getAmount())
        );
        if (otherPayment) {
            return `${CASHBACK_ONLY_BANK_MESSAGE} Odeberte jinou platbu, nebo se vraťte na produkty a cashback zrušte.`;
        }
        if (this.currency.isNegative(-this.change - this.cashback_amount)) {
            const expected = formatCurrency(this.totalDue + this.cashback_amount, this.currency.id);
            const cashback = formatCurrency(this.cashback_amount, this.currency.id);
            return `K cashbacku ${cashback} má platba QR nebo kartou znít na ${expected}. Upravte ji, nebo se vraťte na produkty a cashback změňte.`;
        }
        return "";
    },
});
