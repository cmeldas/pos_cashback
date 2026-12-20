# -*- coding: utf-8 -*-
from odoo.addons.point_of_sale.tests.common import TestPoSCommon
from odoo.tests import tagged


@tagged("post_install", "-at_install")
class TestPosCashback(TestPoSCommon):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.product150 = cls.create_product("Sýr", cls.categ_basic, 150.0)

    def setUp(self):
        super().setUp()
        self.config = self.basic_config

    def _synced_order(self, payments, **order_values):
        """Objednávka na jeden kus za 150, jak ji pošle pokladna po zaplacení."""
        if not self.config.current_session_id:
            self.open_new_session()
        orders = self._create_orders([{
            "pos_order_lines_ui_args": [(self.product150, 1)],
            "payments": payments,
            "pos_order_ui_args": order_values,
        }])
        return next(iter(orders.values()))

    def test_product_data(self):
        product = self.env.ref("pos_cashback.product_cashback")
        self.assertTrue(product.pos_is_cashback and product.available_in_pos and product.sale_ok)
        self.assertEqual((product.type, product.list_price, product.taxes_id.ids), ("service", 100.0, []))

    def test_default_limit(self):
        self.assertEqual(self.basic_config.cashback_max_amount, 2000)

    def test_product_loaded_only_with_limit(self):
        template = self.env.ref("pos_cashback.product_cashback")

        def loaded():
            return template in self.env["product.template"].search(
                self.env["product.template"]._load_pos_data_domain({"pos.config": self.basic_config}))

        self.assertTrue(loaded())
        self.basic_config.cashback_max_amount = 0
        self.assertFalse(loaded())
        self.assertIn("pos_is_cashback", self.env["product.template"]._load_pos_data_fields(self.basic_config))

    def test_synced_order_keeps_purchase_total(self):
        """QR 650 za nákup 150, vráceno 500 v hotovosti: objednávka má celkem 150."""
        order = self._synced_order([(self.bank_pm1, 650.0)], amount_return=-500.0, cashback_amount=500.0)
        self.assertEqual(order.amount_total, 150.0)
        self.assertEqual(order.cashback_amount, 500.0)
        change = order.payment_ids.filtered("is_change")
        self.assertEqual((change.amount, change.payment_method_id.type), (-500.0, "cash"))
        self.assertEqual(sum(order.payment_ids.mapped("amount")), 150.0)

    def test_receipt_labels_change_as_cashback(self):
        order = self._synced_order([(self.bank_pm1, 650.0)], amount_return=-500.0, cashback_amount=500.0)
        html = str(order.order_receipt_generate_html())
        self.assertIn("Cashback (vydáno hotově):", html)
        self.assertNotIn("Change:", html)

    def test_receipt_without_cashback_unchanged(self):
        order = self._synced_order([(self.cash_pm1, 200.0)], amount_return=-50.0)
        html = str(order.order_receipt_generate_html())
        self.assertNotIn("Cashback", html)
        self.assertIn("Change:", html)

    def test_backend_shows_cashback(self):
        """Cashback jde v zadní kanceláři dohledat: pole na objednávce, sloupec v seznamu a filtr."""
        PosOrder = self.env["pos.order"]
        for view_type, xml_id in (
            ("form", "point_of_sale.view_pos_pos_form"),
            ("list", "point_of_sale.view_pos_order_tree"),
            ("search", "point_of_sale.view_pos_order_filter"),
        ):
            arch = PosOrder.get_view(self.env.ref(xml_id).id, view_type)["arch"]
            self.assertIn("cashback_amount", arch, view_type)
        with_cashback = self._synced_order([(self.bank_pm1, 650.0)], amount_return=-500.0, cashback_amount=500.0)
        plain = self._synced_order([(self.cash_pm1, 150.0)])
        found = PosOrder.search([("cashback_amount", ">", 0), ("id", "in", (with_cashback | plain).ids)])
        self.assertEqual(found, with_cashback)

    def test_min_purchase_setting(self):
        """Nejmenší nákup pro cashback: výchozí bez omezení, nastavuje se u pokladny."""
        self.assertEqual(self.basic_config.cashback_min_purchase, 0)
        view = self.env.ref("point_of_sale.res_config_settings_view_form")
        self.assertIn("pos_cashback_min_purchase", self.env["res.config.settings"].get_view(view.id, "form")["arch"])
        settings = self.env["res.config.settings"].create({"pos_config_id": self.basic_config.id})
        settings.pos_cashback_min_purchase = 200
        self.assertEqual(self.basic_config.cashback_min_purchase, 200)

    def test_product_has_tile_image(self):
        """Dlaždice Cashback má v pokladně obrázek hned po instalaci."""
        product = self.env.ref("pos_cashback.product_cashback")
        self.assertTrue(product.image_1920)
        self.assertTrue(product.image_128)
