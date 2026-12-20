# -*- coding: utf-8 -*-
from odoo import api, fields, models


class ProductTemplate(models.Model):
    _inherit = "product.template"

    pos_is_cashback = fields.Boolean(
        string="Cashback v pokladně",
        help="Produkt slouží v pokladně jen k zadání cashbacku. Při placení se z objednávky odebere "
             "a jeho částka se zákazníkovi vydá v hotovosti k platbě QR kódem nebo kartou.",
    )

    @api.model
    def _load_pos_data_domain(self, data):
        domain = super()._load_pos_data_domain(data)
        if data["pos.config"].cashback_max_amount <= 0:
            domain += [("pos_is_cashback", "=", False)]
        return domain

    @api.model
    def _load_pos_data_fields(self, config):
        return super()._load_pos_data_fields(config) + ["pos_is_cashback"]
