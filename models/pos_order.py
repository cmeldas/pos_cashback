# -*- coding: utf-8 -*-
from odoo import fields, models


class PosOrder(models.Model):
    _inherit = "pos.order"

    cashback_amount = fields.Monetary(
        string="Cashback",
        readonly=True,
        copy=False,
        help="Hotovost vydaná zákazníkovi k nákupu (cashback). V objednávce je jako vrácené peníze, "
             "do tržby se nepočítá.",
    )
