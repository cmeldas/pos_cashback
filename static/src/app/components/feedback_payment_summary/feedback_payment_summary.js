import { FeedbackPaymentSummary } from "@point_of_sale/app/components/feedback_payment_summary/feedback_payment_summary";
import { patch } from "@web/core/utils/patch";

/*
 * Obrazovka po zaplacení ukazuje jen zaplacenou částku, vrácené peníze ne. U objednávky
 * s cashbackem proto pod částku přibude připomínka, kolik hotovosti má obsluha vydat.
 */
patch(FeedbackPaymentSummary.prototype, {
    /** Částka k vydání i s měnou; prázdný text, když právě dokončená objednávka cashback nemá. */
    get cashbackToHandOut() {
        const pos = this.env.services.pos;
        const amount = pos?.getOrder?.()?.getCashbackToHandOut?.() || 0;
        return amount ? pos.formatCurrency(amount) : "";
    },
});
