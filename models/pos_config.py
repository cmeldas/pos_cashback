# -*- coding: utf-8 -*-
from odoo import fields, models


class PosConfig(models.Model):
    _inherit = "pos.config"

    cashback_max_amount = fields.Monetary(
        string="Nejvyšší cashback",
        currency_field="currency_id",
        default=2000,
        help="Kolik hotovosti nejvýš vydat k nákupu placenému QR nebo kartou. "
             "0 = cashback v této pokladně vypnutý.",
    )
    cashback_min_purchase = fields.Monetary(
        string="Nejmenší nákup pro cashback",
        currency_field="currency_id",
        default=0,
        help="Od jaké částky nákupu (k úhradě po slevách a zaokrouhlení, bez cashbacku) jde cashback vydat. "
             "0 = bez omezení.",
    )
