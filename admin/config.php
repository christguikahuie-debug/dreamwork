<?php
// === À MODIFIER AVANT LA MISE EN LIGNE ===
$adminPassword = getenv('ADMIN_PASSWORD');
if ($adminPassword === false || $adminPassword === '') {
	throw new RuntimeException('ADMIN_PASSWORD environment variable is not configured.');
}
define('ADMIN_PASSWORD', $adminPassword);
// =========================================
const DATA = __DIR__ . '/../data/offers.json';
const UPLOAD_DIR = __DIR__ . '/../img/uploads/';
