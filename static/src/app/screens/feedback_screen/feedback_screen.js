import { FeedbackScreen } from "@point_of_sale/app/screens/feedback_screen/feedback_screen";
import { patch } from "@web/core/utils/patch";

patch(FeedbackScreen.prototype, {
    /**
     * S automatickým tiskem účtenky obrazovka po zaplacení sama po chvíli odejde. U objednávky
     * s cashbackem zůstane, dokud obsluha neklikne, aby připomínka hotovosti k vydání nezmizela.
     */
    get isAutoSkip() {
        if (this.currentOrder?.cashback_amount > 0) {
            return false;
        }
        return super.isAutoSkip;
    },
});
