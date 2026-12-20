# -*- coding: utf-8 -*-
{
    "name": "Cashback v pokladně",
    "summary": "Výdej hotovosti k nákupu placenému QR kódem nebo kartou: dlaždice Cashback, platba na nákup + cashback, rozdíl vydaný hotově",
    "description": """
Cashback v pokladně
===================

Zákazník zaplatí QR kódem nebo kartou nákup i hotovost, kterou chce, a obsluha mu ji vydá
z pokladny. Obsluha nic nepočítá: nakliká zboží a dlaždici Cashback (každé kliknutí 100 Kč,
jinou částku přepíše jako cenu) a zvolí Platba.

Při placení se řádek Cashback z objednávky odebere a platba QR kódem nebo kartou dostane
částku nákup + cashback. Rozdíl pokladna vrátí v hotovosti, stejně jako když zákazník dá
víc, než má platit. Objednávka má tedy celkem jen nákup: tržba, daně, přehledy prodejů
i účetnictví počítají jen zboží, vydaná hotovost je záporná platba v hotovosti.

Cashback jde jen k nákupu a jen do stropu nastaveného u pokladny (Nastavení → Prodejní místa →
Cashback, výchozí 2 000, 0 = cashback v této pokladně vypnutý). U pokladny jde nastavit
i nejmenší nákup, od kterého se cashback vydává. Na účtence je místo
„Vráceno“ řádek „Cashback (vydáno hotově)“.
""",
    "version": "20.0.1.0.0",
    "category": "Sales/Point of Sale",
    "author": "Matouš Čmelík",
    "website": "https://github.com/cmeldas/pos_cashback",
    "license": "LGPL-3",
    "depends": ["point_of_sale"],
    "data": [
        "data/product.xml",
        "receipt/pos_order_receipt.xml",
        "views/pos_order_views.xml",
        "views/res_config_settings_views.xml",
    ],
    "assets": {
        "point_of_sale._assets_pos": [
            "pos_cashback/static/src/**/*",
        ],
    },
    "installable": True,
    "application": False,
    "auto_install": False,
}
