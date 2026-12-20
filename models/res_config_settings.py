# -*- coding: utf-8 -*-
from odoo import fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = "res.config.settings"

    pos_cashback_currency_id = fields.Many2one(related="pos_config_id.currency_id", string="Měna cashbacku")
    pos_cashback_max_amount = fields.Monetary(
        related="pos_config_id.cashback_max_amount",
        currency_field="pos_cashback_currency_id",
        readonly=False,
    )
    pos_cashback_min_purchase = fields.Monetary(
        related="pos_config_id.cashback_min_purchase",
        currency_field="pos_cashback_currency_id",
        readonly=False,
    )
