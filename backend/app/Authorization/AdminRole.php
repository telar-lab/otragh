<?php

namespace App\Authorization;

enum AdminRole: string
{
    case Owner = 'owner';
    case Manager = 'manager';
    case Accountant = 'accountant';
    case Cashier = 'cashier';
    case CustomerService = 'customer_service';
    case InventoryPurchasing = 'inventory_purchasing';
    case Marketing = 'marketing';
    case AuditorViewer = 'auditor_viewer';
}
