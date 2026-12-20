import { PosStore } from "@point_of_sale/app/services/pos_store";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { patch } from "@web/core/utils/patch";

patch(PosStore.prototype, {
    showCashbackAlert(body) {
        this.dialog.add(AlertDialog, { title: "Cashback", body });
    },

    /** Proč cashback v dané částce v této pokladně nejde; prázdný text, když jde. */
    getCashbackProblem(amount) {
        const max = this.config.cashback_max_amount;
        if (!(max > 0)) {
            return "Cashback je v této pokladně vypnutý.";
        }
        if (!this.currency.isPositive(amount)) {
            return "Částka cashbacku musí být kladná.";
        }
        if (this.currency.isPositive(amount - max)) {
            return `Nejvyšší cashback v této pokladně je ${this.formatCurrency(max)}.`;
        }
        // Vrácená hotovost se zaokrouhluje; cashback mimo násobek by se nevydal celý.
        const rounding = this.config.cash_rounding && this.config.rounding_method;
        if (rounding && !this.currency.isZero(rounding.round(amount) - amount)) {
            return `Cashback zadejte v násobcích ${this.formatCurrency(rounding.rounding)}, menší částky pokladna v hotovosti nevrací.`;
        }
        if (!this.config.payment_method_ids.some((method) => method.type === "cash")) {
            return "Cashback se vydává z hotovosti a tato pokladna platbu hotovostí nemá.";
        }
        return "";
    },

    /**
     * Převede řádky Cashback na částku k vydání: řádky z objednávky odebere a součet uloží
     * do `cashback_amount`. Vrací false (a řekne proč), když cashback k objednávce nejde.
     * Objednávka bez řádku Cashback žádný cashback nemá, i kdyby v ní částka zůstala
     * (třeba po obnovení stránky na platební obrazovce).
     */
    async applyCashback(order) {
        const lines = order.getCashbackLines();
        if (!lines.length) {
            if (order.cashback_amount) {
                order.cashback_amount = 0;
            }
            return true;
        }
        const amount = this.currency.round(lines.reduce((sum, line) => sum + line.priceIncl, 0));
        let problem = this.getCashbackProblem(amount);
        if (!problem) {
            for (const line of lines) {
                order.removeOrderline(line);
            }
            order.cashback_amount = amount;
            await this.reapplyGlobalDiscount(order);
            // Jen k nákupu: co zbylo k úhradě (po slevách a zaokrouhlení), musí být kladné
            // a aspoň ve výši nejmenšího nákupu nastaveného u pokladny.
            const minPurchase = this.config.cashback_min_purchase;
            if (!this.currency.isPositive(order.totalDue)) {
                problem = "Cashback jde jen k nákupu. Přidejte zboží.";
            } else if (minPurchase > 0 && this.currency.isNegative(order.totalDue - minPurchase)) {
                problem = `Cashback jde až k nákupu od ${this.formatCurrency(minPurchase)}. Nákup je ${this.formatCurrency(order.totalDue)}.`;
            }
            if (problem) {
                await this.restoreCashbackLine(order);
            }
        }
        if (problem) {
            this.showCashbackAlert(problem);
            return false;
        }
        return true;
    },

    /**
     * Procentní sleva na celou objednávku (modul pos_discount) se počítá ze všech řádků, tedy
     * i z řádku Cashback, a po jeho odebrání se sama nepřepočítá. Bez přepočtu by zákazník
     * dostal slevu i z vydané hotovosti.
     */
    async reapplyGlobalDiscount(order) {
        const discount = order.globalDiscountPc;
        if (discount?.value && typeof this.applyDiscount === "function") {
            await this.applyDiscount(discount.value, discount.type, order);
        }
    },

    /** Opak applyCashback: vrátí cashback do objednávky jako řádek, aby šel upravit. */
    async restoreCashbackLine(order) {
        const amount = order?.cashback_amount;
        if (!order || order.finalized || !(amount > 0)) {
            return;
        }
        order.cashback_amount = 0;
        const template = this.models["product.template"].find((product) => product.pos_is_cashback);
        if (template) {
            await this.addLineToOrder(
                { product_tmpl_id: template, price_unit: amount, qty: 1 },
                order,
                {},
                false
            );
        }
    },

    async pay() {
        const order = this.getOrder();
        if (order && !order.finalized) {
            if (!(await this.applyCashback(order))) {
                return;
            }
            order.removeOutdatedCashbackPayments();
        }
        const result = await super.pay(...arguments);
        if (order && this.router.currentScreen() !== "PaymentScreen") {
            // Na platební obrazovku se nedošlo: cashback nesmí zůstat schovaný v objednávce.
            await this.restoreCashbackLine(order);
        }
        return result;
    },

    async onClickBackButton() {
        if (this.router.currentScreen() === "PaymentScreen") {
            await this.restoreCashbackLine(this.getOrder());
        }
        return super.onClickBackButton(...arguments);
    },

    /** Rychlá platba platební obrazovku přeskakuje, cashback se vydává jen přes tlačítko Platba. */
    async validateOrderFast(paymentMethod) {
        const order = this.getOrder();
        if (order?.getCashbackLines().length) {
            this.showCashbackAlert("S cashbackem zvolte tlačítko Platba, rychlá platba ho neumí.");
            return;
        }
        if (order?.cashback_amount && !order.finalized) {
            order.cashback_amount = 0;
        }
        return super.validateOrderFast(...arguments);
    },

    /**
     * Objednávka s cashbackem se po potvrzení platby QR nebo kartou nedokončí sama: platební
     * obrazovka zůstane s popiskem „Cashback – vydej hotově“, dokud ji obsluha nepotvrdí.
     */
    async autoValidateOrder(args = {}) {
        const { order = this.getOrder() } = args;
        if (order?.cashback_amount > 0) {
            return false;
        }
        return super.autoValidateOrder(...arguments);
    },
});
