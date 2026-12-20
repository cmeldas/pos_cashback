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
