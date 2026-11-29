// Catalogue exercises that have a 3D animation from the Atelier player (public/mannequin/, copied
// by scripts/sync-mannequin.mjs). Key: the player's exercise id; value: the catalogue ids it shows.
const BY_ANIM = {
  'planche': ['1706', '5159', '7859', '2978', '8610', '7389', '1110', '3861', '7275', '0463', '2347', '2358', '2135'], 'planche-laterale': ['5879', '2164', '6737', '3337', '4457', '10041', '3544', '6026', '1098', '4458', '0715', '0706', '2899', '0705', '0714', '4811', '1470', '2349'], 'dead-bug': ['4840', '4097', '4056', '4124', '2938', '4839', '0276', '1243', '7839', '4047', '4127', '9517'], 'bird-dog': ['4060', '1241', '3141', '4416', '3511', '2880'],
  'hollow': ['1246'], 'squat': ['3535', '6336', '5630', '3392', '9702', '4561', '7577', '9691', '6600', '4797', '6344', '1197', '3948', '4714', '1580', '10914', '3001', '0852', '1143'], 'fente-arriere': ['7326', '5312', '5582', '3481', '1581', '6048', '1129'], 'squat-bulgare': ['4442', '7551', '3743'],
  'pont-fessier': ['1408', '4447', '7277', '3236', '5805', '3523', '8358', '10904', '1422', '0142', '0484', '6435', '4511', '3013', '2471', '0145', '0486', '0485', '6050'], 'mollets': ['10547', '4802', '5700', '4895', '3390', '10819', '1154', '9310', '3018', '4760', '5009', '1490', '1373', '3120', '3534', '1372'], 'pompe': ['1273', '1306', '11717', '5460', '3947', '4192', '3981', '9325', '1172', '3910', '8076', '1274', '3580', '4521', '6959', '2350', '2351', '5556', '0662', '0915', '1486'], 'pompe-genoux': ['10882', '1182', '3211'],
  'rowing-table': ['1223', '3538', '4770', '3486', '3487', '0808', '3550', '4780', '4781', '4782', '4783', '4784', '4785', '4806', '4773', '1184', '3537', '0499', '2298', '3381', '0498', '0497', '2300', '3382', '3388', '3485', '3495', '3506', '3536', '3749', '4769', '4917', '4974', '5517', '7554', '1080', '1071', '1120'], 'traction': ['0466', '0467', '0720', '4207', '4726', '4913', '4983', '6961', '10902', '1865', '3019', '0678', '3290', '2986', '10662', '1088', '5522', '7228', '1127', '5473', '1866', '5479', '1198', '0652', '0841', '7385', '0651', '1429', '1367', '0670', '1763'], 'dips': ['2346', '4360', '3443', '0129', '1767'], 'montees-genoux': ['4420', '0480', '9679', '3677', '0829', '10759', '3556', '3701'],
  'chat-vache': ['4580', '1051', '0942', '2106'], 'fente-rotation': ['1688', '11088'], 'course': ['3196', '3656', '4229', '4258', '10747', '3637', '0685', '4004', '0684'], 'talons-fesses': ['1549', '1589', '3037'],
  'sauts-chevilles': ['9408', '10890', '10756', '1698', '3198', '0782', '7543', '1473', '2612', '3676', '3678', '3885', '5038', '10751', '4904', '9070'], 'pompe-inclinee': ['0494', '6550', '9312', '3812', '0493', '3785', '5637'], 'pompe-pike': ['3904', '2921', '2831', '3383', '3401', '3402'], 'superman': ['3228', '3827', '4924', '6019', '3483', '4935', '5471', '2844', '2394', '3436', '10345', '3454'],
  'chaise-mur': ['0624', '0731', '0810', '1562', '1603', '0734', '1546', '7557'], 'releve-jambes': ['5031', '0910', '0912', '1002', '2157', '6810', '0620', '3590', '4001', '5472', '8194', '9971', '4020', '2801', '2802', '3263', '1245', '1163', '4419', '4808', '4975'], 'mountain-climber': ['5680', '9048', '5598', '0630', '5213', '0827', '4976', '5156', '1084'], 'burpee': ['0501', '7619', '5968', '3153', '1160', '3457', '4548', '5039', '1201', '3864'],
  'jumping-jack': ['0264', '0683', '3113', '4711', '5105', '3220', '3219', '7555', '3270', '3223', '3094', '3108', '3224', '2465'], 'souleve-roumain': ['5555'], 'curl-biceps': ['0853', '1032', '0294', '0416', '2401', '2922', '4336', '3068', '5857', '6232', '4369'], 'developpe-couche': ['5091', '1258', '0045', '5660', '1751', '10560', '2336', '2338', '2339', '2340', '2341', '2342', '3729', '5013', '4201', '4070', '1497', '7620', '4069', '4068', '3310', '0025', '3174', '3185', '6813'],
  'developpe-incline': ['5261', '6218', '3545', '4015', '1214', '1281', '1289', '1282', '0314'], 'rowing-haltere': ['4837', '4730', '0292', '2393', '10329', '1236', '0064', '0589', '4569', '1360'], 'tirage-vertical': ['1863', '5326', '6356', '6881', '1347', '11309', '0007', '0153', '0205', '1325', '2544', '4217', '11253', '3358', '4957', '2291', '2330', '0198', '0150', '0579', '0197', '1870', '2665', '0177'],
  'rowing-barre': ['3721', '2343', '3992', '3991', '4126', '0076', '5853', '3017', '1349', '0027', '0606'], 'souleve-de-terre': ['9865', '9866', '11055', '0074', '6034', '5702', '5014', '4199', '4841', '2354', '2357', '2729', '1515', '1535', '11093', '0032', '0966', '0967', '6692'], 'developpe-militaire': ['4175', '11716', '0426'], 'elevations-laterales': ['4871', '4967', '5631', '5635', '5458', '7449', '0335', '3825', '3879', '4211', '10040', '8847', '4852', '4191', '2234', '0334', '6074', '0584', '1876', '3343', '3740'],
  'triceps-poulie': ['0607', '1033', '2198', '0172', '3920', '4960', '11051', '3719', '0201', '0241', '0200', '1605', '2249', '2405', '4355'], 'squat-barre': ['2950', '5017', '5701', '1514', '4178', '4219', '2359', '2360', '2361', '2362', '10092', '1435', '1436', '1868', '1527', '4362', '4064', '3530', '0043', '3593', '1461', '1462', '3184', '0878'], 'fentes-halteres': ['5076', '5095', '10055', '3339', '3635', '1696', '1175', '1658', '1551', '0381'], 'souleve-roumain-halteres': ['4822', '10199', '11058', '1556', '1459', '0432', '0434', '3340', '3894', '6041', '6049', '4293', '4861', '3733'],
  'hip-thrust': ['5476', '3562', '1060', '2754', '2072', '4050'], 'leg-extension': ['1571', '5178', '1874', '0585', '1873', '7327', '3386', '7108', '3007', '3518', '5664'], 'leg-curl': ['0582', '9676', '1586', '10763', '3508', '0599', '8604', '4903'], 'presse-cuisses': ['8375', '9387', '7107', '6354', '1232', '1572', '1573', '1574', '6601', '4327', '6734', '7593', '8660', '10198', '2287', '2749', '1027', '0740', '3617', '3616', '1425', '0739', '2224', '1463', '1464', '0760', '1575'],
  'chest-press': ['1041', '1195', '1299', '1300', '1301', '1479', '2278', '2659', '2974', '4371', '5576', '5815', '10670', '2144', '4213', '10672', '10669', '0576', '0577', '10671', '1029', '1455', '2277'], 'adducteurs-machine': ['0598', '1867'], 'abducteurs-machine': ['5349', '2746', '0597', '1869', '3006', '6785'],
  'pec-deck': ['5843', '9398', '3344', '3869', '1030', '0596'], 'oiseau-machine': ['8990', '0154', '0225', '11254', '4122', '4012', '0191', '3912', '0215', '0602', '0601', '5527', '11718'], 'shoulder-press': ['0603', '0587', '0869', '2318', '1454', '2962', '1862', '6076'], 'rowing-assis': ['0581', '2662', '2663', '4378', '1356', '1348', '11056', '0208', '3233', '4391', '1717', '5090', '5179', '11057', '2464', '4214', '1321', '1320', '1237', '0213', '5447', '11257', '3096', '0571', '6032', '3357', '0861', '0180', '1323', '0163', '1238', '0239', '2661', '0588', '1350', '2265', '2664', '3102'],
  'vis-a-vis': ['0155', '1270', '4374', '8141', '0227', '1269', '11250', '5173'], 'face-pull': ['5524', '5658', '3697', '0202', '0203', '0233', '3232', '3914', '7744', '5656', '5609', '11060', '1113'], 'banc-lombaires': ['1170', '1171', '5051', '5813', '4455', '0489', '0488', '1465', '1860', '0573', '2266', '5035', '0891', '0902', '1079', '10977', '7328'], 'crunch-machine': ['2276', '2314', '0600', '5583', '3882', '3883', '3881', '1452', '0595', '2268', '3760', '1857', '0212'],
  'smith-squat': ['1434', '1594', '1598', '0750', '4179', '11303', '0770', '3281', '3856', '1596'], 'curl-poulie': ['0575', '0195', '1632', '1644', '4838', '5297', '1645', '5703', '11763', '4345', '1633', '0868', '1607', '1630', '1861', '0229'], 'mollets-machine': ['1050', '1164', '1393', '1395', '0763', '1394', '1216', '1220', '1385', '2335', '7176', '7177', '2315', '1253', '0738', '1391', '2334', '1392', '1383', '1384', '2289', '0605', '0594'], 'traction-assistee': ['10903', '10660', '4206', '5801', '2997', '9510', '1094', '4920', '0015', '0970', '9511', '0017', '1432'],
  'hack-squat': ['4951', '5784', '1875', '1039', '1038', '1579', '6523', '1583', '0743', '0741', '0755', '1992', '4100', '0046', '5516', '7566'], 'presse-horizontale': ['3385', '2611', '2267', '2951', '3768', '6355'], 'hip-thrust-machine': ['0756', '11053', '3874', '6465', '9848', '2747', '2148', '11054', '2146', '2743', '2742', '7384', '3110', '2147'], 'kickback-machine': ['1037'],
  // variants made for the app (atelier PR #86)
  'curl-marteau': ['3554', '1671', '1674', '1666', '1681', '1676', '0370', '0298', '1657', '1659', '1678', '0313', '0312', '2485', '2402'], 'curl-barre': ['1683', '4546', '0023', '0038', '2413', '5669', '5696', '0070', '0059', '0089', '4338', '4721', '0031', '0447', '2407'], 'developpe-couche-halteres': ['4834', '4835', '4836', '5067', '6272', '7994', '5284', '3695', '2982', '4731', '1743', '0436', '10042', '1624', '1283', '4184', '3681', '0289', '6057'], 'pompe-diamant': ['0660', '0975', '0283', '0259'],
  'traction-supination': ['0638', '5236', '4919', '2987', '4415', '4181', '5474', '8189', '0253', '1326', '0140', '0674', '4724', '4725', '1327', '0139', '4102', '5008'], 'rowing-halteres': ['5232', '5661', '6146', '6136', '4758', '7625', '2325', '2326', '2327', '3799', '4741', '4744', '1329', '1328', '0377', '0293', '6059'], 'souleve-roumain-barre': ['9494', '9876', '5327', '1532', '10047', '1542', '1543', '1544', '4173', '0085', '0116', '6552', '8712'], 'squat-bulgare-halteres': ['7550', '7590', '7598', '6328', '1550', '0411', '0882', '4443', '3767', '2290', '0410'],
  'developpe-militaire-barre': ['0788', '0086', '5328', '5668', '0105', '0087', '1456', '1457', '1162', '1165', '1226', '3186', '4346'], 'ecarte-halteres': ['3334', '4342', '3911', '4150', '1285', '1450', '1286', '1288', '1292', '0308', '3175', '2337'], 'releve-genoux-suspendu': ['5107', '6548', '0011', '4767', '3890', '9819'], 'releve-jambes-suspendu': ['0826', '3623', '5477', '2963', '11878', '0866', '2127', '1764', '0473', '0472', '0475', '0474', '2887'],
  'dips-barres': ['0639', '2462', '3287', '3288', '3289', '4775', '0591', '1451', '1871', '1755', '3313', '1103', '1095', '1072', '1093', '0009', '0019', '2364', '4205', '4719', '2363', '8143', '0677', '1442', '0251', '0814', '1430'], 'split-squat': ['9315', '8755', '10907', '2368', '10906', '6327', '0781', '4000', '2752', '6046', '4290'], 'goblet-squat': ['7469', '9484', '10191', '4738', '1760', '4816', '6544'],
  'elevation-laterale-poulie': ['2924', '3342', '3880', '0178', '0192'], 'oiseau-halteres': ['4832', '5606', '7995', '3696', '4066', '4235', '0386', '3664', '0380', '0383', '0378', '2292', '0379', '2487', '5303', '6061'], 'fente-avant': ['9700', '9701', '0612', '3470', '1460', '4949', '4950', '4959', '3356', '4295', '5823'],
  'step-up': ['2925', '4821', '9490', '10120', '0431', '0733', '3711', '10864', '4986', '3444', '4579', '4795', '5277', '10048', '1008', '5314'], 'leg-curl-allonge': ['6161', '0911', '11567', '4292', '4733', '3195', '1590', '0586'], 'swing-kettlebell': ['0549', '3571', '4167', '3680', '6043', '3368', '3397', '4678', '5864'],
  'pont-fessier-barre': ['5451', '1409', '2964'], 'hip-thrust-une-jambe': ['5671', '5774', '4902', '1061', '2071', '4792', '1062'], 'souleve-terre-kettlebell': ['8892', '11287', '3322', '9609'], 'rowing-kettlebell': ['4536', '0541'],
  'goblet-squat-kettlebell': ['10674', '3579', '7548', '7563', '7751', '5880', '9485', '5301', '4123', '0534', '10673', '0533', '5496', '2993'], 'dips-chaises': ['0672', '4364', '5513', '1744', '1754', '4728', '4729', '3387', '0830', '0812', '0813', '0815', '1399', '1753', '4352'], 'fente-croisee': ['1510', '6318', '3769'], 'l-sit': ['1402', '3420', '10951', '3419'], 'etirement-flechisseurs': ['1053', '6771', '4930', '4296', '11904'],
  'developpe-couche-serre': ['1719', '0052', '0055', '4856', '2187', '0030'], 'developpe-incline-barre': ['0048', '1173', '1257', '5011', '0047'], 'good-morning': ['5313', '9515', '5911', '4850', '4851', '0044', '0115', '0749', '1519', '1513', '4817', '6424', '6425'], 'front-squat': ['4218', '7578', '0042', '0029', '3311', '4848', '0039', '1433', '1595', '2966', '3309', '3349', '3354', '6044'],
  'rowing-debout': ['5632', '1541', '0120', '0119', '0121', '4408'], 'barre-front': ['0056', '1720', '1721', '4344', '0035', '4803', '4804', '0057', '0060', '0061'], 'pullover-haltere': ['3735', '4538', '4318', '0288', '1284', '1291', '1294', '1444', '2566', '0375', '0433', '2365', '3176', '4326', '3188', '5330', '7113', '6060'], 'crunch': ['6144', '3282', '4101', '4624', '10873', '10879', '4248', '6752', '4332', '3838', '7414', '3279', '3640', '9010', '0831', '0274', '4727', '0275', '2344', '0634', '0832', '6052', '3422', '4253', '1250', '3821', '4252'], 'extension-triceps-nuque': ['0430', '6067', '4667'],
  'elevation-frontale': ['5092', '5944', '6143', '1230', '3913', '3689', '3980', '4236', '4071', '0376', '1176', '10183', '10559', '0310', '0309', '3428', '6073', '0834', '1075', '5859'], 'tirage-vertical-serre': ['1204', '3563', '4948', '5581', '1047', '7583', '0818', '2616'], 'developpe-epaules-assis': ['0290', '1231', '0405', '3122'], 'squat-sumo': ['4909', '6796', '4805', '1064', '4936', '5004', '3142', '8608'],
  'squat-saute': ['3650', '4965', '3887', '3892', '11781', '3765', '9513', '9514', '1584', '4709', '10053', '4844', '9606', '10160', '4254', '1600', '4242', '1472', '5865', '3272', '6222', '1117', '5745', '0514', '0513', '3222', '3543', '3704', '4118', '3877'], 'russian-twist': ['4646', '0687', '0845', '0846', '2371', '6055', '1247'],
  'pompe-large': ['4807', '9311', '1311'], 'curl-inverse': ['0080'], 'crunch-inverse': ['0873', '0242', '5274', '4333', '1845', '1854', '2850', '0872', '0487', '0865', '3393', '4018', '1852', '1855', '4886', '11010', '4019', '4778'], 'kickback-triceps': ['0333'], 'fente-laterale': ['5310', '8987', '2972', '4788', '0711', '1899', '1904', '1877', '1900', '8971', '1132'],
  // stretches (atelier lot 8)
  'etirement-quadriceps': ['1059', '3504', '4300', '1953', '11903'], 'etirement-ischios-assis': ['0692'], 'etirement-mollet-mur': ['1377', '1407', '4510', '1848', '11452', '1054', '4931', '1398'], 'etirement-pectoraux': ['1271', '4515', '1488', '1782', '1971', '1974', '1787', '1405'],
  'etirement-triceps': ['0643', '0817', '1828', '1986'], 'etirement-epaule-croise': ['0669', '1980', '1793', '1792', '1981', '1984', '2087'], 'posture-enfant': ['0945', '8130'], 'cobra': ['1482'], 'papillon': ['1494', '1169', '4867'],
  'genou-poitrine': ['1810', '0559'],
  'chien-tete-en-bas': ['3469', '0949'], 'pigeon': ['1943', '6761'], 'pliure-avant': ['3248', '3249', '0959', '0789', '6764', '1916', '3630'], 'torsion-allongee': ['4609', '1491', '3639', '2116', '0615'],
  'etirement-poignets': ['0561'], 'fessier-figure-4': ['1056'],
  // atelier lot 10
  'fente-arriere-barre': ['5825', '0769', '1518', '0078', '0077'], 'fente-avant-barre': ['0054'], 'fente-avant-halteres': ['1557', '0336', '3341', '6047', '2424', '3351'], 'rowing-debout-halteres': ['5666', '0437', '1765', '6071'],
  'souleve-terre-halteres': ['0300', '4914', '5119', '0578', '3308', '4618', '5988'], 'souleve-terre-sumo': ['3731', '4107', '4864', '5910', '5912', '5577', '4203', '0117', '7374', '8192'], 'sit-up': ['5237', '6809', '4535', '5072', '0992', '0981', '1498', '4748', '3389', '5963', '3329', '3942', '11282', '1758', '6555', '0736', '0456', '0457', '0735', '3204', '3679', '0508', '1137', '1187', '4756'], 'pompe-declinee': ['5866', '0279'],
  // atelier lot 11
  'curl-marteau-poulie': ['1639', '1640', '5370', '0166', '0165', '11261'], 'curl-inverse-poulie': ['1616', '0209', '1635', '0206', '1608', '2954'], 'rowing-debout-poulie': ['0246'], 'elevation-frontale-barre': ['3989', '0107', '10588', '0041'],
  'squat-halteres': ['5634', '9690', '5096', '4754', '2803', '2804', '3707', '0412', '1655', '0413', '1555'], 'step-up-sans-poids': ['0938', '3009', '0801', '11450'], 'curl-assis': ['0393', '1677', '0391', '3083', '1641'], 'pont-fessier-une-jambe': ['2159', '2158', '2473', '2475', '5167', '4690', '7418', '4044', '3583', '9359', '10549', '5198', '6001', '0726', '3435', '3645', '4791', '6000'],
  // atelier lot 12
  'squat-large-barre': ['0124'], 'elevation-frontale-poulie': ['2689', '4014', '0162', '0161', '0164', '6543', '11277', '2515'], 'battements-jambes': ['9321', '4768', '4779', '4980', '0459', '2891', '1179', '1244'], 'ciseaux-allonge': ['2892', '3586', '0622', '2862'],
  'pompe-mur': ['2740', '0659', '0658'], 'bateau': ['4392', '0136'],
  // atelier lot 13
  'step-up-barre': ['11879', '0884', '3728', '0114'], 'squat-serre-barre': ['0063', '5633'], 'developpe-couche-large': ['0122'], 'rowing-debout-large': ['0123'],
  'curl-barre-large': ['1629', '0113'], 'triceps-poulie-supination': ['0207', '1606', '2406'], 'developpe-assis-barre': ['4866', '10049', '3990', '0091', '1045'],
  // atelier lot 14
  'squat-banc-barre': ['4962', '4061', '0026', '1509'], 'squat-banc-halteres': ['4752', '0291'], 'squat-barre-tete': ['0069', '3709', '4186', '11252', '4294'], 'squat-saute-barre': ['1539', '1420', '0053'],
  'rowing-barre-serre': ['0062'], 'tirage-vertical-supination': ['5123', '2736', '0245', '0673', '10503', '1013'], 'rowing-assis-large': ['0160', '0159', '0218'], 'tirage-bras-tendus': ['4180', '0232', '1229', '0199', '0238', '8297', '0237', '1067', '6036'],
  // atelier lot 15
  'curl-alterne': ['5201', '6757', '5469', '2352', '4152', '3687', '1664', '1679', '1660', '1684', '1670', '11864', '1653', '1649', '1652', '0285', '2403', '1196', '6068'], 'curl-marteau-alterne': ['1648', '1669', '1646', '1663', '6147', '6069'], 'curl-assis-alterne': ['3761'], 'squat-vitesse-barre': ['0101'],
  'sit-up-3-4': ['3201', '3202', '3203', '0001'], 'planche-laterale-genoux': ['2155', '3460', '5047', '0133', '0701', '1469'], 'good-morning-assis': ['0090', '3759'],
  // atelier lot 16
  'elevations-laterales-assis': ['2317', '4238', '9933', '0396', '0395'], 'developpe-epaules-assis-alterne': ['3546', '0388'], 'mollets-halteres': ['5698', '0417'], 'curl-inverse-halteres': ['3688', '0384', '1414', '1654', '6265', '0429', '0382', '6070'],
  'curl-barre-serre': ['4981', '1506', '0446', '0106'], 'pompe-inclinee-serree': ['11315', '0490', '5160'], 'developpe-couche-smith': ['1309', '9385', '0748', '1308'], 'developpe-couche-serre-smith': ['1625', '1626', '0751'],
  // atelier lot 17
  'extension-triceps-halteres': ['6221', '1729', '1733', '1735', '1746', '0337', '0362', '0306', '0330', '0373', '0344', '0346', '1191', '2738', '0351', '2589'], 'squat-saute-halteres': ['1554', '10987', '1552', '0371'], 'traction-assistee-supination': ['1222', '4718', '1431', '0572'], 'traction-mixte': ['0627'],
  'kickback-haltere': ['4961', '7879', '7880', '1730', '1737', '1740', '1742', '0354'], 'kickback-halteres-debout': ['1741', '1739', '0420', '6066'],
  'mollets-barre': ['1370', '2990', '0773', '0111', '0108'], 'squat-bulgare-barre': ['4349', '0099'], 'curl-inverse-barre': ['0081', '10110', '3988', '0110', '0451'], 'rowing-barre-supination': ['0118'],
  'developpe-militaire-neutre': ['0427'], 'developpe-epaules-assis-neutre': ['0404'], 'developpe-militaire-alterne': ['3972', '0414'],
  'elevation-frontale-assis': ['4411', '0392', '3726'], 'elevation-frontale-assis-alterne': ['0387'],
  'developpe-militaire-un-bras': ['5667', '6890', '6891', '8502', '4577', '0286', '10043', '0361', '0360', '2381', '0590'], 'elevation-laterale-un-bras': ['2415', '0323', '0408', '0356', '0355', '2690'], 'rowing-debout-un-bras': ['0363'], 'curl-inverse-un-bras': ['0425'],
  'elevation-frontale-alterne': ['4341', '0415', '6075'],
  'developpe-neutre-un-bras': ['0424'], 'developpe-kettlebell-un-bras': ['0524', '2942', '3736', '9703', '0539'], 'developpe-kettlebell-alterne': ['0547', '0520'],
  'developpe-kettlebell-assis': ['3737', '0546', '1438'], 'rowing-kettlebell-alterne': ['5867', '7230', '0522'],
  'militaire-smith': ['0747', '0772', '10863', '4174', '0774', '0766', '1224'], 'developpe-assis-smith': ['0765'], 'rowing-debout-smith': ['0775'], 'souleve-de-terre-smith': ['4171', '1597', '8800', '0752'],
  'developpe-incline-smith': ['0757', '10116'], 'developpe-couche-smith-inverse': ['0754', '0764'], 'developpe-incline-smith-inverse': ['0758'],
  'rowing-serre-smith': ['1361', '0761', '2671'], 'rowing-large-smith': ['1359', '11762', '3945', '5316', '0762'],
  'mollets-assis-barre': ['5484', '0088', '4155', '5483', '1371', '2666', '4370', '1379'], 'developpe-kettlebell': ['0553', '3572'], 'curl-poulie-un-bras': ['1642', '3925', '0190', '2656', '1203'],
  'developpe-couche-neutre': ['3319', '0352', '0340', '1177'], 'developpe-incline-neutre': ['1618', '1619', '1620', '1623', '0324', '0321'], 'developpe-couche-serre-halteres': ['4237', '0296', '1731', '3075'],
  'developpe-couche-un-bras': ['3738', '3739', '3333', '1622', '11800', '0343', '0342'], 'crunch-bras-tendus': ['0267', '4009'],
  'curl-incline': ['6264', '6149', '5449', '1661', '0350', '1662', '0322', '0374', '1665', '3682', '0315', '0318', '4973', '0317', '3764', '4743'], 'curl-marteau-incline': ['1233', '0320'], 'elevation-laterale-pouces': ['0311'], 'elevation-frontale-haute': ['0419'],
  'curl-poignets': ['6359', '4908', '3345', '0859', '0364', '0369', '0367', '0365', '0366', '0401'], 'curl-poignets-inverse': ['6366', '0358', '0368', '1441', '6362', '0385'], 'curl-poignets-barre': ['1426', '1412', '3987', '0455', '6360', '0126', '0125', '0247', '1016', '5862'], 'curl-poignets-inverse-barre': ['0771', '0079', '1411', '0104', '6263', '0082', '2683'],
  'curl-poignets-neutre': ['1415', '0397', '4154'], 'curl-concentration': ['5298', '5921', '8613', '6150', '9931', '0452', '0454', '1627', '1628', '1682', '2348', '2900', '6406', '0592', '1614', '1615', '1872', '2660', '9862', '5299', '1673', '3084', '1680', '1667', '1675', '3963', '4017', '2353', '0353', '0402', '0372', '0428', '0422', '1647', '0297', '6063', '0976', '1631', '5856'], 'curl-concentration-inverse': ['0403'],
  'kickback-assis': ['0394'], 'kickback-assis-un-bras': ['0398'], 'curl-concentration-debout': ['0421', '0418', '2414'],
  'extension-nuque-un-bras': ['6158', '6159', '6148', '1738', '4343', '0423', '5863'], 'extension-nuque-barre': ['1749', '0109'], 'extension-nuque-assis': ['0389', '2188', '2189', '7892'], 'extension-nuque-barre-assis': ['1718', '0092', '0453', '4092'],
  'mollets-une-jambe': ['11650', '4796', '5052', '5003', '1387', '10548', '3712', '4761'], 'mollets-une-jambe-haltere': ['0400', '1380', '1381', '0727', '0409', '1178', '3713', '3973'], 'curl-zottman': ['1672', '2293', '2294', '4110', '0439'],
  'split-squat-barre': ['9041', '9042', '11568', '0768', '6329', '2809', '2810', '3030', '10054'], 'fente-croisee-halteres': ['0881', '8664', '3723', '6606'], 'developpe-arnold': ['4833', '6142', '4065', '4120', '4745', '4108', '4067', '0287', '2137', '0523'],
  'fente-laterale-halteres': ['4753', '1694', '1553', '4562', '4732', '4853', '1215', '3448'], 'fente-laterale-barre': ['1410', '0097', '0098'], 'curl-bras-ecartes': ['1228', '2321'],
  'pullover-barre': ['0034', '0037', '1255', '4340', '1448', '0073', '4339', '1316', '7565', '2285', '8750'],
  'hip-thrust-haltere': ['6160', '6735', '3873', '4742', '5754', '2760', '4448'], 'hip-thrust-une-jambe-haltere': ['4755', '8075'], 'pont-fessier-haltere': ['4291', '5554', '3335', '4751', '4887', '2154', '2555'],
  'fente-avant-kettlebells': ['3574', '5336'],
  'squat-sumo-kettlebell': ['2751', '4089', '5073'], 'squat-sumo-haltere': ['2431', '4030', '2807', '2808', '0435', '5121', '2323', '6045'], 'squat-sumo-barre': ['9493', '1063'],
  'fente-avant-front': ['3399', '4382', '4409', '3398', '4441'], 'fente-arriere-front': ['4390'], 'split-squat-front': ['4397'],
  'split-squat-goblet': ['2956', '3691', '5028'], 'fente-croisee-goblet': ['3683', '3732'], 'squat-bulgare-goblet': ['7549'], 'squat-sumo-goblet': ['7547'],
  'squat-banc-goblet': ['3692'], 'chaise-mur-goblet': ['1558', '7559'], 'souleve-terre-sumo-kettlebell': ['4046', '4403'], 'planche-inversee': ['1148', '5045', '0867', '4934'], 'crunch-poulie-genoux': ['0175', '11270', '5741'],
  'developpe-genoux-un-bras': ['11016', '11017'], 'developpe-genoux-un-bras-kettlebell': ['2927', '4446', '2932', '2934'], 'ecarte-incline': ['6820', '0331', '1279', '1449', '1278', '1280', '6162', '0319'], 'rowing-incline-halteres': ['5697', '9698', '4425', '4426', '9699', '3320', '2511', '1331', '1330', '0327'], 'oiseau-incline': ['4239', '2470', '0341', '0345', '0348', '1048', '0359', '2500', '3694', '3943', '0326'], 'elevation-frontale-supination': ['11014'],
  'developpe-decline-halteres': ['5097', '1287', '0301'], 'developpe-decline-barre': ['1256', '10115', '0753', '5010', '0033', '0036'], 'developpe-decline-marteau': ['1617', '0303'], 'ecarte-decline': ['0307', '1276', '0302'], 'crunch-decline': ['2130', '0277'], 'sit-up-decline': ['3670', '4735', '4734', '4906', '1864', '0282', '5515', '0281'],
  'developpe-couche-poulie': ['1268', '3363', '3364', '11764', '11274', '1211', '1267', '0151', '11256'], 'developpe-incline-poulie': ['0169', '11264'], 'ecarte-poulie': ['0179', '3868', '10095', '5814', '0185', '11273'], 'ecarte-incline-poulie': ['0170', '1264', '0171'],
  'ecarte-decline-poulie': ['0158'], 'developpe-militaire-poulie': ['4010', '11260', '1209', '0219'], 'developpe-militaire-alterne-poulie': ['0148'],
  'developpe-decline-poulie': ['1261'], 'souleve-de-terre-poulie': ['2836', '0157'], 'rowing-poulie-un-bras': ['0193', '10667', '5369', '5518', '11263', '0167', '7564', '0189', '11269'],
  'developpe-incline-poulie-un-bras': ['1265'], 'developpe-decline-poulie-un-bras': ['1260'], 'ecarte-decline-poulie-un-bras': ['1262'],
  'triceps-poulie-un-bras': ['5033', '0149', '1609', '1227', '1723', '0231'], 'curl-inverse-poulie-un-bras': ['1413'],
  'pull-through-poulie': ['2744', '3352', '0196', '1206', '2324'],
  'abduction-poulie': ['11266', '2755', '2756', '10860', '3048'], 'adduction-poulie': ['0168', '11267'], 'extension-hanche-poulie': ['0228', '0880', '11259', '5120', '1031', '11570', '4034'],
  'flexion-hanche-poulie': ['11265', '8191'],
  'kickback-poulie': ['4545', '4566', '4567', '4578', '0860', '1068'], 'kickback-poulie-debout': ['4421', '5470', '1728'],
  'mollets-poulie': ['1375'], 'mollets-une-jambe-poulie': ['1376'], 'rowing-assis-un-bras': ['1235', '4215', '1313', '5553', '10112', '10437', '0214', '1205'],
  'extension-nuque-poulie': ['7864', '0173', '1725', '4351', '0176', '1859', '4893', '5528', '4115', '0194', '1722', '1724', '3040', '11436'], 'extension-nuque-poulie-un-bras': ['4958', '0152', '3353', '11279', '1727'],
  'curl-poulie-haute': ['1638', '1637', '1636'], 'curl-poulie-haute-assis': ['1643', '6266'],
  'flexion-laterale-haltere': ['0407', '4335', '6054'], 'flexion-laterale-kettlebell': ['4396'], 'flexion-laterale-poulie': ['3841', '4685', '0223', '0222', '5657', '11278'],
  'flexion-laterale-mains-nuque': ['3256', '4322'],
  'flexion-laterale-bras-leve': ['3253', '4810', '2117', '2119', '3997', '1802', '4312', '2113'], 'flexion-laterale-bras-joints': ['3254', '4671'],
  'curl-elastique': ['4087', '4088', '3123', '4085', '4063', '4357', '4086', '4138', '8327'], 'curl-alterne-elastique': ['0005', '0968'], 'curl-marteau-elastique': ['0897', '4687', '4619'], 'curl-inverse-elastique': ['0917', '6195'],
  'elevation-laterale-elastique': ['1017', '0907', '1508', '0793'], 'elevation-frontale-elastique': ['0977', '0978'], 'developpe-epaules-elastique': ['1499', '4686', '1012', '0997', '0698', '5205', '8364'],
  'rowing-penche-elastique': ['4452', '4570', '0892', '3899', '4698', '3858'], 'oiseau-elastique': ['0893', '3971', '6486', '4682', '4114', '0993'], 'souleve-jambes-tendues-elastique': ['3771', '1023', '0919', '1009', '1010'],
  'rowing-debout-elastique': ['0934', '1500'],
  'triceps-elastique': ['4142', '1504', '1502', '4688', '4680', '3939', '4139', '4359', '4694'], 'tirage-bras-tendus-elastique': ['0928', '4576'], 'face-pull-elastique': ['1006', '1022', '5607', '1503', '4568', '5317', '6252'], 'rowing-assis-elastique': ['0990', '5005', '3144', '4145', '4147', '4148', '4454', '3121', '3896', '3845'],
  'kickback-elastique': ['0903', '4143', '1150', '6065'],
  'developpe-debout-elastique': ['1254', '4544', '11285', '3124', '4684', '0989', '4076', '3780', '5608', '4074', '0923', '3359', '3758'], 'developpe-debout-alterne-elastique': ['4079', '4077'], 'ecarte-debout-elastique': ['3757', '4078', '4075', '4073', '0913', '0908', '0188', '4922'],
  'tirage-genoux-elastique': ['4144', '3326', '0974', '3116', '0905', '4358'], 'tirage-genoux-un-bras-elastique': ['0983'], 'tirage-serre-assis-elastique': ['3117'],
  'mollets-elastique': ['1369', '0894', '0973', '1505', '2425'], 'mollets-une-jambe-elastique': ['1000', '0999'],
  'etirement-ischios-allonge': ['1406', '4929', '1576'],
  'posture-chameau': ['3505', '6303'],
  'etirement-poignet-flechisseurs': ['1850', '1824', '1825', '2093', '1814', '1826', '2089', '2095'], 'etirement-poignet-extenseurs': ['11383', '1822', '1823', '1827', '2096', '2091'],
  'nuque-flexion': ['4509', '1837', '1836'], 'nuque-extension': ['0250', '1833', '1839', '4280'], 'nuque-avant-arriere': ['10555', '0462', '3441'],
  'nuque-laterale': ['0713', '0716', '1403', '7306', '6765', '5058'], 'nuque-rotation': ['1831', '1843'],
  'bras-tendus-haut': ['1777', '1797', '1983', '1788', '1816'], 'ouverture-poitrine': ['1167'], 'coudes-arriere': ['4672'], 'genou-poitrine-debout': ['4287', '1811'],
  'cercles-bras': ['3996', '3905'], 'cercles-coudes': ['0256'], 'dos-rond-bras-devant': ['1795', '1365', '1794', '4875'], 'etirement-bras-leve-rotation': ['1796'],
  'inclinaison-bras-cotes': ['0794'], 'ischios-talon-devant': ['1909', '3468', '1908'], 'pliure-avant-jambes-croisees': ['1917'], 'demi-squat-inclinaison': ['6006'],
  'rotation-buste-debout': ['5126', '3391', '10566', '0931', '3591', '3847', '4696', '1011', '0608', '10065', '5333', '1453', '0583', '0243', '0862', '1069', '1207', '1208', '5118', '11271', '11251', '0230', '3408', '4855', '3407', '1813', '6540', '2110'], 'mains-jointes-dos': ['1970', '1480', '3516'], 'squat-profond-coudes': ['3119', '3132', '4387', '1931', '1893'], 'flechisseurs-hanche-debout': ['1949'],
  'cambrure-debout': ['2108', '3517'], 'cercles-hanches': ['3411', '4615', '4286'], 'cercles-genoux': ['4278', '0257'], 'bras-enroules': ['3995'], 'petit-soldat': ['5978'],
  'baton-inclinaison': ['5405', '5400', '2120'], 'baton-derriere-dos': ['5401', '9180'], 'baton-rotation': ['5403'], 'baton-passe-dessus': ['5404', '4607', '10936'],
  'good-morning-baton': ['4547', '5672', '4604', '4605'], 'squat-tete-baton': ['4606'], 'elevation-frontale-baton': ['9187', '9980'],
  'souleve-terre-trap-bar': ['5304', '0811', '4105', '4842'], 'rowing-trap-bar': ['4104'], 'squat-saute-trap-bar': ['4166'],
  'mollets-kettlebells': ['5854'], 'elevations-laterales-assis-kettlebells': ['6833'],
  'haussement-halteres': ['0304', '0305', '0329', '0406', '10901'], 'haussement-barre': ['4016', '2928', '4964', '0095', '5662'], 'haussement-barre-large': ['5224', '4862'], 'haussement-barre-dos': ['3730', '5226'],
  'haussement-smith': ['0604', '0580', '1221', '1439', '5448', '0767', '5223'], 'haussement-sans-poids': ['4361'], 'haussement-trap-bar': ['4103'],
  'haussement-poulie': ['4111', '0220'], 'haussement-elastique': ['1018'], 'haussement-assis-halteres': ['4053'], 'haussement-smith-dos': ['0746', '5225'], 'haussement-kettlebells': ['6194'],
  'curl-ez': ['4422', '5240', '1458', '2404', '5450'], 'curl-ez-large': ['2741'], 'barre-front-ez': ['0449', '2186', '0448', '1747', '1748', '5873', '4130'], 'developpe-serre-ez': ['2432', '0450'], 'curl-poignets-ez': ['6358', '5579'],
  'curl-poignets-inverse-ez': ['6361', '6365', '6364'], 'rowing-debout-ez': ['7114'], 'rowing-ez-supination': ['1344'], 'pullover-ez': ['3010'],
  'pull-through-elastique': ['0991', '5837', '1087'], 'curl-poignets-inverse-elastique': ['0994'], 'pallof-elastique': ['3776', '4106', '4193', '4224', '0979', '4240', '1202', '4356'],
  'rotation-externe-elastique': ['4194', '5087', '0921', '2151', '6441', '8361', '0935', '8363', '0864', '3684', '0235'], 'rotation-interne-elastique': ['5088', '5089', '0216', '0924', '8360'],
  'pallof-squat-elastique': ['3774', '3796', '3524'], 'pallof-fente-elastique': ['3775', '3797', '10184'], 'pallof-verticale-elastique': ['1015', '1213'],
  // atelier lot 84 : abdos au sol
  'crunch-croise': ['3283', '1188', '3280', '4992', '3944', '2312', '3484', '0821', '4354', '0263', '0470', '0635', '0443', '0262', '0823', '3621', '1495', '4620', '6016'], 'velo-abdos': ['0972', '3778', '6211', '5265', '5266', '2838', '5250', '0003', '0147', '2395', '2420', '4699', '7212'],
  // atelier lot 85 : abdos genoux en l'air
  'crunch-genoux-leves': ['0268', '0871'], 'cocoons': ['0260'],
  // atelier lot 86 : abdos au sol (toe touch, V-up)
  'crunch-jambes-verticales': ['5514', '5050', '0273', '3212', '3231', '5275', '6002'], 'releve-v': ['6799', '6805', '2815', '0969', '1014', '3336', '4250', '4002', '0502', '0507'],
  // atelier lot 88 : relevé de jambes assis
  'releve-jambes-assis': ['9487', '0555', '8946', '0689'],
  // atelier lot 89 : abdos assis
  'flutter-assis': ['3962'], 'genoux-poitrine-assis': ['3509'],
  // atelier lot 94 : planche dynamique
  'planche-lever-jambe': ['4386', '9821', '1134', '1135', '3982', '3501'],
  // atelier lot 95 : planche appui haut
  'planche-tape-epaule': ['9999', '8399', '3239', '3699'], 'planche-lever-bras': ['4622', '1440', '2894', '2895'],
  // atelier lot 100 : abduction de hanche debout
  'abduction-hanche-debout': ['4031', '8085', '10820', '11569', '4136', '10651', '1034', '0710', '0790', '0791', '1427', '3929', '2767', '3853'],
  // atelier lot 101 : hanche debout
  'adduction-hanche-debout': ['1035', '2768', '5169', '4029'], 'extension-hanche-debout': ['0980', '4035', '0927', '1021', '0792', '2737', '2769', '9324', '0901', '2286'], 'flexion-hanche-debout': ['2770', '1507'],
  // atelier lot 103 : soulevé une jambe
  'souleve-roumain-une-jambe': ['4971', '7648', '1757', '3928', '10915', '10862', '10916', '6042', '0886', '1155', '1693', '1756', '3338'],
  // atelier lot 104 : leg curl debout
  'leg-curl-debout': ['4347', '4033', '1547', '0795'],
  // atelier lot 106 : pistol squat
  'pistol-squat': ['4892', '4790', '3493', '1578', '7561', '7560', '1476', '1759', '1762', '2375'],
  // atelier lot 128 : saut groupé
  'tuck-jump': ['1570', '3700', '3706'],
  // atelier lot 129 : bear crawl
  'bear-crawl': ['4170', '3965', '6442', '3360', '6599'],
  // atelier lot 130 : position du crabe
  'crab': ['10995', '2842', '5054', '5881'],
  // atelier lot 131 : inchworm
  'inchworm': ['3854', '2793', '1471', '3698'],
  // atelier lot 132 : plank jack
  'plank-jack': ['1478', '3930', '7210', '2792'],
  // atelier lot 133 : tape-épaule (variantes)
  'tape-epaule-genoux': ['4506'], 'tape-epaule-inclinee': ['3348'], 'tape-epaule-declinee': ['3823'],
  // atelier lot 134 : posture du lézard
  'lezard': ['5892'],
  // atelier lot 135 : posture de la grenouille
  'grenouille': ['6292'],
  // atelier lot 136 : étirement du scorpion
  'scorpion': ['4631'],
  // atelier lot 137 : T au sol, pont jambes tendues
  't-sol': ['7217', '3225', '5041'], 'pont-jambes-tendues': ['4255', '7419'],
  // atelier lot 138 : jambes alternées sur le dos, planche sur un bras
  // atelier lot 139 : low jacks, pas de côté, extension du dos au sol (+ 3013 pont, 4826 jambes alternées)
  // atelier lot 140 : squat + montée de genou
  'squat-genou': ['3092', '4435'],
  // atelier lot 141 : sissy squat à genoux
  'sissy-squat-genoux': ['4722', '9988'],
  // atelier lot 142 : planche latérale avec rotation
  'planche-laterale-rotation': ['2866', '4991', '0820', '7854'],
  // atelier lot 143 : planche latérale jambe levée
  // atelier lot 144 : planche latérale coude au genou
  'planche-laterale-coude-genou': ['3503', '6210', '4334'],
  // atelier lot 145 : planche latérale genou du dessus levé
  'planche-laterale-genou-leve': ['6466'],
  // atelier lot 146 : planche puis planche latérale
  'planche-vers-laterale': ['3954'],
  // atelier lot 147 : pompe + rotation en planche latérale
  'pompe-rotation': ['3492', '3553', '4859', '0664', '3964'],
  // atelier lot 148 : crunch sur le côté (+ 5250 vélo, 4354 crunch croisé, 4009 bras tendus)
  'crunch-cote': ['0708', '0707', '4812', '4787'],
  // atelier lot 149 : crunch jambe tendue, crunch + relevé des jambes
  'crunch-jambe-tendue': ['6005', '4331'], 'crunch-releve-jambes': ['4095'],
  // atelier lot 150 : pompes sur les genoux (larges, serrées, diamant)
  'pompe-genoux-large': ['3557'], 'pompe-genoux-serree': ['2398'], 'pompe-genoux-diamant': ['1174'],
  // atelier lot 151 : pompe archer, pompe genoux mains décalées
  'pompe-archer': ['3294', '4153'], 'pompe-genoux-decalee': ['5278'],
  // atelier lot 152 : pompe + genou vers la poitrine
  'pompe-genou': ['4860', '0654', '8894'],
  // atelier lot 153 : planche et pompe spiderman
  'planche-spiderman': ['6092', '7463'], 'pompe-spiderman': ['0778', '4162'],
  // atelier lot 154 : pompe hindoue
  'pompe-hindoue': ['4984', '3488', '3217', '3662'],
  // atelier lot 156 : pont avec marche, pont jambe vers le plafond
  'pont-marche': ['10870', '2166', '6570', '3561', '3394'], 'pont-jambe-verticale': ['2474', '2863'],
  // atelier lot 157 : pont en table
  'pont-table': ['4800'],
  // atelier lot 158 : pont en table jack, fente basse bras levés
  'pont-table-jack': ['10057'], 'fente-basse-bras-haut': ['6007', '6008', '6618'],
  // atelier lot 159 : fentes bras tendus au-dessus de la tête
  'fente-avant-bras-haut': ['9611', '3702'], 'fente-arriere-bras-haut': ['6551'],
  // atelier lot 160 : fente arrière + genou haut / coup de pied
  'fente-arriere-genou': ['7412', '3952', '3655'], 'fente-arriere-coup-pied': ['0676', '3966'],
  // atelier lot 161 : fente sprinter
  'fente-sprinter': ['3480', '3482'],
  // atelier lot 162 : fente diagonale, fente jambe arrière levée
  'fente-diagonale': ['4552'], 'fente-jambe-levee': ['3581'],
  // atelier lot 163 : squat bras levés (+ 11 ids squats)
  'squat-bras-haut': ['0783', '1685'],
  // atelier lot 164 : squat cosaque (+ squat jacks → low jacks)
  'squat-cosaque': ['3643', '2569', '4789'],
  // atelier lot 165 : sissy squat debout
  'sissy-squat': ['0851', '1489', '4723'],
  // atelier lot 166 : skater squat, squat sumo doigts au sol
  'skater-squat': ['3367', '4363'], 'squat-sumo-sol': ['4417'],
  // atelier lot 167 : squat + développé, squat + coup de pied latéral
  'squat-developpe': ['4499', '4703'], 'squat-coup-pied-cote': ['1400'],
  // atelier lot 168 : squat sur banc, squat + rotation
  'squat-banc': ['1593', '10168', '6541', '2560', '9323'], 'squat-torsion': ['0822'],
  // atelier lot 169 : squat thrust, demi-squat + pointe des pieds
  'squat-thrust': ['3705'], 'squat-mollets': ['4160'],
  // atelier lot 170 : kickback jambe tendue, coup de pied avant
  'kickback-jambe-tendue': ['3114', '4772', '6209'], 'coup-pied-avant': ['4586', '4594', '4587', '4596', '4585', '4616', '6013', '2304'],
  // atelier lot 171 : quatre pattes jambe sur le côté
  'quadrupede-cote-plie': ['3035'], 'quadrupede-cote-tendu': ['2875', '4896', '4691'],
  // atelier lot 172 : coups de pied latéral et front snap
  'coup-pied-lateral': ['2307'], 'coup-pied-front': ['2305', '2303', '2309'], 'coup-pied-circulaire': ['4588', '4597', '2302', '2301', '2308'],
  // atelier lot 174 : battements à plat ventre, genou haut / talon-fesse
  'battements-ventre': ['3227', '3433'], 'genou-talon': ['4634', '0481'],
  // atelier lot 175 : fente sautée
  'fente-sautee': ['1166', '4771', '3582', '5148'],
  // atelier lot 176 : sauts du patineur
  'sauts-patineur': ['11782', '0564', '6958', '10732', '8916', '3361', '3095', '5153'],
  // atelier lot 177 : skip, sauts sur une jambe
  'skip': ['3199', '6100', '3091', '4918'], 'sauts-une-jambe': ['10754', '7455', '9066', '10818', '4245', '1592', '5482', '11647'],
  // atelier lot 178 : saut avec torsion
  'saut-torsion': ['5966', '5124'],
  // atelier lot 179 : saut de grenouille
  'saut-grenouille': ['3088', '0461'],
  // atelier lot 180 : clamshell, adduction allongé sur le côté
  'clamshell': ['2150', '2461', '4870'], 'adduction-allonge': ['3667', '5998'],
  // atelier lot 181 : pont grenouille, hip thrust à genoux
  'pont-grenouille': ['2757', '6464', '3181'], 'hip-thrust-genoux': ['4669'],
  // atelier lot 182 : extension de hanche à plat ventre, abduction allongé
  'extension-hanche-ventre': ['0614', '1776'], 'abduction-allonge': ['10899', '11644', '2419', '0837', '3268', '4156', '0617', '4051'],
  // atelier lot 183 : moulin, coude au genou debout
  'moulin': ['3908'], 'coude-genou-debout': ['3086'],
  // atelier lot 184 : essuie-glaces
  'essuie-glace': ['1249'], 'essuie-glace-plie': ['1248'],
  // atelier lot 185 : torsions assis
  'torsion-assise-tete': ['2329', '2868'], 'torsion-assise-bras': ['4307'],
  // atelier lot 186 : de genoux à debout (+ 8 ids genoux)
  'genoux-debout': ['10750', '5152', '10058'],
  // atelier lot 187 : relevés de genoux suspendu alterné / oblique
  'releve-genou-alterne-suspendu': ['10735'], 'releve-genoux-oblique-suspendu': ['1761'],
  // atelier lot 188 : step-up + genou
  'step-up-genou': ['0479', '5155'], 'step-up-coude-genou': ['0800'],
  // atelier lot 190 : dips au sol, sit-up jambes tendues
  'dips-sol': ['3012', '5110', '5130'], 'sit-up-jambes-tendues': ['4008'],
  // atelier lot 191 : toucher du pied alterné, planche inversée jambe levée
  'toucher-pied-alterne': ['10188', '3250'], 'planche-inversee-jambe': ['3663'],
  // atelier lot 192 : planche toucher du pied
  'planche-toucher-pied': ['3814', '4023'],
  // atelier lot 193 : suspension à la barre, traction scapulaire (+ 10 ids tractions/suspendu)
  'suspension-barre': ['5055'], 'traction-scapulaire': ['10948', '0688', '11015', '4177'],
  // atelier lot 194 : équerre, battements, tenue creuse suspendu
  'equerre-suspendu': ['11877'], 'battements-suspendu': ['4766'], 'creux-suspendu': ['6547'],
  // atelier lot 195 : pieds à la barre, front lever
  'pieds-barre': ['3891'], 'front-lever-groupe': ['9043', '9044'], 'front-lever': ['3295', '3296', '11090', '9045', '7251'],
  // atelier lot 196 : traction en équerre, traction archer
  'traction-equerre': ['3418'], 'traction-archer': ['3293'],
  // atelier lot 197 : Y à plat ventre, toucher de talons (+ 6 ids)
  'y-sol': ['6350', '5800', '5822'], 'toucher-talons': ['0006'],
  // atelier lot 198 : boxe dans le vide
  'boxe-jab': ['2272', '4582', '4589'], 'boxe-direct': ['2273', '4583', '4591', '4824'], 'boxe-crochet-gauche': ['2271'], 'boxe-crochet-droit': ['3171', '4584', '4592'],
  'boxe-uppercut-droit': ['2274', '4593'], 'boxe-uppercut-gauche': ['2275', '4590'], 'boxe-jab-direct': ['3531'],
  // atelier lot 199 : boxe blocage, sautillement, squat croisé, pas + jab
  'boxe-blocage': ['4581'], 'boxe-sautillement': ['3532'], 'boxe-squat-croise': ['5233'], 'boxe-pas-jab': ['6027'],
  // atelier lot 200 : A à plat ventre, nage, superman alterné
  'a-sol': ['5040'], 'nage-sol': ['2870'], 'superman-alterne': ['7216', '5048', '5049', '4702', '4715', '1612'],
  // atelier lot 201 : cobra bras le long du corps, relevé de tête, superman torsion
  'cobra-dos': ['3230', '3226'], 'tete-ventre': ['5060', '5061'], 'superman-torsion': ['4091'],
  // atelier lot 202 : squat sur pointes, squat bûcheron, sit-up croisé
  'squat-pointes': ['3927'], 'squat-bucheron': ['5882'], 'sit-up-croise': ['3951', '5334', '0495', '1190', '2523', '0718'],
  // atelier lot 203 : mollets en appui penché (+ 7 ids par nom)
  'mollets-ane': ['0833', '0284'], 'mollets-ane-une-jambe': ['1386'],
  // atelier lot 206 : marches chargées
  'marche-fermier': ['10676', '2133', '2917'], 'marche-fermier-kettlebells': ['3576', '4528'], 'marche-valise': ['2910', '5099'],
  'marche-bras-tete': ['2913', '4244'], 'marche-un-bras-tete': ['3548', '9697'], 'marche-goblet': ['2916'],
  // atelier lot 207 : marches barre, trap bar, haut/bas
  'marche-barre-tete': ['2914'], 'marche-trap-bar': ['2912'], 'marche-haut-bas': ['2911'],
  // atelier lot 208 : thrusters
  'thruster-halteres': ['5066', '9693', '2968', '2969'], 'thruster-kettlebells': ['0550'], 'thruster-un-bras': ['4540'], 'thruster-un-bras-kettlebell': ['9692', '4541', '4518'],
  // atelier lot 209 : épaulés
  'clean-halteres': ['0295', '4449', '4889', '4739'], 'clean-un-bras': ['5101'], 'clean-kettlebells': ['0552'], 'clean-kettlebell-un-bras': ['0518', '0525', '0526', '0535', '4530', '4543', '1567', '1565'],
  'clean-developpe-halteres': ['2814', '10117', '3347', '4574', '3547', '3560', '3400', '4377', '4439', '4740'], 'clean-developpe-un-bras': ['2732'], 'clean-developpe-kettlebell-un-bras': ['3577', '4533', '5335', '4531', '5855', '0537', '4542'],
  // atelier lot 210 : arrachés, swing un bras
  'snatch-halteres': ['10044'], 'snatch-un-bras': ['3888', '6152'], 'snatch-kettlebells': ['0529'], 'snatch-kettlebell-un-bras': ['4210', '0542', '4532'], 'swing-kettlebell-un-bras': ['10192', '8366', '1568', '4527'],
  // atelier lot 211 : moulins chargés
  'moulin-haltere': ['4888', '4901'], 'moulin-kettlebell': ['0554', '0517'], 'moulin-double-kettlebell': ['0530'], 'moulin-bas-haltere': ['4746'],
  // atelier lot 212 : relevé turc partiel
  'releve-turc-partiel': ['0551', '4230', '3323', '4057'],
  // atelier lot 213 : push press (+ jetés)
  'push-press-barre': ['4857', '1851', '1200', '1529'], 'push-press-halteres': ['1700', '4389'], 'push-press-kettlebells': ['0528', '0527'], 'push-press-kettlebell-un-bras': ['0540', '0538'],
  // atelier lot 214 : haltérophilie à la barre
  'clean-barre': ['1537', '1516', '1528', '0648', '1520', '5704', '5287', '1521', '3183', '5075'], 'clean-developpe-barre': ['5188', '5192', '0786', '1538', '1525', '0028', '5122', '5190'],
  'snatch-barre': ['1534', '1524', '0067', '1531', '1536', '1533', '1530', '1522', '1526', '1523'], 'tirage-haut-barre': ['10106', '10107', '5705'],
  // atelier lot 215 : tirages d'haltérophilie
  'tirage-epaule-barre': ['1517'], 'tirage-arrache-barre': ['0776'],
  // atelier lot 216 : rotations chargées
  'russian-twist-haltere': ['5938', '4972', '0686', '0849', '4041', '3449', '4750', '4249'], 'russian-twist-kettlebell': ['4393', '10327', '8371'], 'squat-bucheron-haltere': ['5108'], 'squat-bucheron-kettlebell': ['8025'], 'halo-kettlebell': ['0532', '2939', '8331'],
  // atelier lot 217 : kettlebell contre la poitrine, rowing aux deux kettlebells
  'fente-arriere-goblet-kettlebell': ['7581', '7582', '10562', '3575', '5070'], 'fente-laterale-goblet-kettlebell': ['11286', '4524', '6193', '4045', '4098'], 'split-squat-goblet-kettlebell': ['4444', '4059'], 'step-up-goblet-kettlebell': ['4400', '4440', '4134'], 'rowing-kettlebells': ['1345', '6156'],
  // atelier lot 218
  'extension-nuque-kettlebell': ['5860'], 'squat-banc-goblet-kettlebell': ['4963'], 'pistol-squat-kettlebell': ['0544'],
  // atelier lot 219
  'split-squat-halteres': ['2957', '2812', '4048', '3710', '2960'], 'floor-press-halteres': ['5093', '9213', '0519', '0531', '1298', '4845', '4846', '3668'], 'ecarte-sol-halteres': ['5079', '5098', '5858', '11284', '4149'], 'extension-triceps-sol-halteres': ['4151'], 'floor-press-barre': ['0065', '3724'], 'floor-press-inverse-barre': ['3917'], 'thruster-barre': ['3305', '1540'], 'rowing-incline-barre': ['3654', '4423', '4424', '0248', '0049', '2509', '1317'], 'squat-zercher': ['5670', '0127', '1545', '1446'], 'marche-zercher': ['2915'], 'marche-valise-barre': ['2918'], 'marche-fermier-barres': ['2734'], 'rowing-penche-poulie': ['6513', '6514', '6515', '6516', '6517', '10646', '10867', '10866', '1194', '1351', '11880', '4899', '3200', '4062', '1318', '1322', '1319', '1324', '1046', '3859', '4011', '4368', '4367'], 'squat-poulie': ['11268'], 'fente-laterale-poulie': ['3350', '3355', '11255'], 'crunch-poulie-debout': ['0226', '0874'], 'crunch-elastique-debout': ['1007', '1020', '1005'], 'crunch-elastique-genoux': ['0985', '4083', '4080', '4720'], 'extension-nuque-elastique-un-bras': ['0998', '4140', '4141'], 'curl-haut-elastique': ['0986', '4084'], 'rowing-debout-devant-poulie': ['0234'], 'rowing-debout-devant-elastique': ['0930'],
  // atelier lot 267 : sangles de suspension
  'rowing-sangles': ['1133', '6259', '1086', '6220', '2834', '4450', '4818', '5006', '4911'], 'developpe-sangles': ['1124', '1126', '1073', '5738', '1111', '1128'], 'curl-sangles': ['1123', '6237', '1070', '6234', '5007', '1108'], 'oiseau-sangles': ['1090', '4923', '1130'], 'y-sangles': ['1107'], 'ecarte-sangles': ['1074', '5737'], 'leg-curl-sangles': ['1083', '4819', '4912'], 'squat-sangles': ['7279'], 'extension-triceps-sangles': ['1149', '5876', '1104'], 'jackknife-sangles': ['1112', '1082', '1081', '7274'], 'squat-bulgare-sangle': ['1099', '1100'], 'pont-fessier-sangles': ['1078'], 'rollout-sangles': ['1091', '4799', '4979', '1144', '1122'], 'poussee-traineau': ['4428', '8702'], 'tirage-traineau': ['5143', '9939', '2906', '5193'], 'rowing-traineau': ['2563'], 'curl-traineau': ['2901'], 'tirage-menton-traineau': ['2909'],
  // atelier lot 286 : landmine
  'developpe-landmine-un-bras': ['5094', '10190', '4202'], 'developpe-landmine': ['5074', '10056'], 'squat-landmine': ['7626', '4246', '4090', '5628'], 'souleve-roumain-landmine': ['4113', '4247', '7883'], 'rowing-landmine-un-bras': ['4038', '5034'], 'fente-arriere-landmine': ['3919', '4040'], 'souleve-une-jambe-landmine': ['3918', '5307', '6553'], 'thruster-landmine': ['2976'], 'cordes-ondulatoires': ['0128', '3369', '3379', '3380'], 'cordes-slam': ['3384'], 'cordes-cote': ['3371', '3373', '3374'], 'traction-corde': ['11714', '0680', '10439'], 'squat-elastique': ['2153', '6744', '4137', '0784', '1004', '4683'], 'split-squat-elastique': ['0987', '4135', '4679', '1001'], 'thruster-elastique': ['2970'], 'fentes-elastique': ['0909'], 'squat-saute-elastique': ['3878'], 'rowing-debout-un-bras-elastique': ['4695'], 'developpe-un-bras-elastique': ['2996'], 'rowing-un-bras-elastique': ['10668', '4146', '4575', '0988', '4453'], 'renegade-row-halteres': ['8222', '8223', '8225', '10185', '2961', '4736', '2980'], 'renegade-row-kettlebells': ['0521'],
  // atelier lot 228 : disque
  'elevation-frontale-disque': ['4847', '7588'], 'curl-disque': ['6698'], 'rowing-disque': ['3860'], 'marche-disque-tete': ['5498'], 'fente-arriere-disque-tete': ['11657'], 'fente-avant-disque-tete': ['9610'], 'halo-disque': ['6549'], 'souleve-une-jambe-kettlebell': ['10561', '3734', '4523', '1569'], 'souleve-une-jambe-halteres': ['2750', '3651', '10865', '2805', '2806'], 'souleve-decale-halteres': ['4757'], 'souleve-decale-barre': ['11789'], 'souleve-valise-kettlebell': ['4133'], 'tirage-haut-sumo-kettlebell': ['0548', '4132'], 'tirage-haut-sumo-barre': ['1199'],
  // atelier lot 231 : ballon lesté
  'russian-twist-medecine': ['10552', '0694', '0131', '1707', '0014'], 'wall-ball': ['10108', '4243', '3442', '1353', '2458', '5161'], 'fente-avant-medecine-tete': ['1692'], 'squat-bucheron-medecine': ['1704', '9025', '4383', '1699', '1697'], 'halo-medecine': ['4375'], 'slam-medecine': ['0640', '10118', '10558', '10197', '1354'], 'masse-pneu': ['1496'], 'squat-bosu': ['10868', '1705'], 'marche-sac': ['10387', '2712'], 'souleve-roumain-sac': ['10730'], 'roue-abdos': ['6215', '2296', '2937', '7019', '0857', '4093', '4189', '0084'], 'velo-appartement': ['2193', '0798', '2138', '2279', '3893'], 'velo-elliptique': ['2140', '2658', '2331', '2141', '2192', '4259'], 'course-tapis': ['2197', '3666'], 'rameur': ['1161'], 'ergometre-ski': ['2142'], 'velo-bras': ['2139'], 'fente-arriere-barre-tete': ['3725'], 'fente-avant-halteres-tete': ['4865'], 'fente-avant-kettlebell-tete': ['5071'],
  // atelier lot 233 : swiss ball
  'leg-curl-ballon': ['9047', '1417', '0569', '5036'], 'crunch-ballon': ['0269', '2469', '3606', '0840', '0271', '0272', '2297', '0021', '3332'], 'pont-hanches-ballon': ['2200', '1065'], 'extension-dos-ballon': ['1336', '1343', '0835', '1314', '1333', '1334', '1335'], 'pull-in-ballon': ['0650', '0503'], 'pompe-declinee-ballon': ['1296', '0278'], 'pompe-mains-ballon': ['0657', '4121', '0655', '0656', '2328'], 'curl-assis-ballon': ['0390', '0847'], 'curl-assis-alterne-ballon': ['1650', '1668'], 'developpe-epaules-ballon': ['3690'], 'elevations-laterales-ballon': ['4055'], 'developpe-ballon': ['1293'], 'ecarte-ballon': ['1277'], 'pullover-ballon': ['1295', '0842'], 'kickback-ballon': ['1734'], 'extension-nuque-ballon': ['4054', '1736'], 'developpe-un-bras-ballon': ['1290'], 'hyper-inverse-ballon': ['6145', '3180', '3870', '5803', '4777', '3178', '10861', '9009', '0675'],
  'planche-laterale-jambe': ['0703', '1774', '3264', '4863', '6207', '4907', '6208'],
  'low-jacks': ['0610', '0785', '7556'], 'pas-cote-alterne': ['0628', '10762', '2165', '2926', '6607', '4436'], 'extension-dos-sol': ['1352'],
  'marche-jambes-tendues': ['1181', '3496', '4826', '0619', '10913'], 'releve-jambes-alterne': ['1180', '0623'], 'planche-un-bras': ['3983'],
  // atelier lot 108 : donkey kick (quadrupède)
  'donkey-kick': ['1183', '6038', '0906', '2149', '2161', '7281', '11059', '4677', '1049', '3034', '6316', '6747'],
  // atelier lot 109 : flexion latérale bras le long
  'flexion-laterale-bras-le-long': ['0002', '2864', '5699', '2787'],
}
// The same exercise again in the catalogue (its female version, or a "v. 2" of the same name): same animation.
const SAME_AS = {
  '0077': '0078', '0119': '0120', '0121': '0120', '0125': '0126', '0132': '3639', '0135': '1241', '0146': '3037',
  '0156': '0868', '0249': '1051', '0252': '4509', '0265': '4296', '0275': '0274', '0280': '0279', '0309': '0310',
  '0312': '0313', '0317': '0318', '0342': '0343', '0360': '0361', '0395': '0396', '0440': '4671', '0441': '1167',
  '0444': '4672', '0465': '0463', '0485': '0486', '0497': '0499', '0513': '0514', '0516': '3094', '0644': '4004',
  '0658': '0659', '0671': '0872', '0705': '0706', '0714': '0715', '0745': '4312', '0787': '1197', '0802': '1064',
  '0804': '3436', '0869': '0603', '0877': '5813', '0896': '5607', '0916': '1502', '0918': '3896', '0920': '3780',
  '0929': '3845', '0937': '4510', '0940': '4300', '1057': '1169', '1067': '0238', '11250': '0227', '11305': '3281',
  '11306': '0767', '11320': '3692', '11435': '11436', '11441': '1316', '11442': '0830', '1177': '0340',
  '1179': '0459', '11881': '0126', '1196': '0285', '1244': '0459', '1371': '0088', '1405': '4515', '1455': '0577',
  '1555': '0413', '1847': '4286', '1849': '11383', '1860': '0489', '1867': '0598', '1869': '0597', '2106': '1051',
  '2196': '0685', '2210': '0417', '2211': '0605', '2213': '0085', '2214': '0032', '2215': '0044', '2216': '1060',
  '2217': '0291', '2218': '0336', '2219': '0381', '2220': '0413', '2221': '0431', '2222': '1459', '2223': '0586',
  '2225': '0026', '2226': '0078', '2227': '0099', '2229': '0120', '2230': '0162', '2231': '0192', '2232': '0246',
  '2233': '0310', '2235': '0392', '2236': '0396', '2237': '0405', '2238': '0447', '2239': '0313', '2240': '0391',
  '2241': '0433', '2242': '0027', '2243': '0198', '2245': '0861', '2247': '0150', '2248': '0194', '2251': '0351',
  '2253': '0308', '2254': '0289', '2255': '0596', '2256': '0585', '2257': '0599', '2277': '0577', '2280': '1943',
  '2281': '1760', '2299': '0499', '2313': '0168', '2318': '0603', '2322': '5121', '2356': '0534', '2369': '0175',
  '2370': '3030', '2372': '0297', '2373': '0354', '2374': '0514', '2376': '0129', '2377': '2951', '2378': '1490',
  '2379': '1326', '2380': '0426', '2381': '0361', '2384': '0743', '2386': '2137', '2387': '1269', '2388': '0047',
  '2389': '0063', '2390': '0430', '2391': '0030', '2392': '0378', '2426': '0185', '2427': '1030', '2433': '2432',
  '2437': '0333', '2438': '0200', '2440': '0025', '2441': '0314', '2445': '1452', '2449': '0282', '2450': '0277',
  '2452': '0301', '2453': '0033', '2456': '0576', '2457': '0577', '2467': '0118', '2476': '0001', '2477': '0041',
  '2478': '0054', '2479': '0080', '2480': '0095', '2482': '0293', '2483': '0294', '2484': '0300', '2485': '0313',
  '2486': '0340', '2488': '2188', '2493': '0315', '2494': '0320', '2498': '0451', '2499': '0446', '2501': '0114',
  '2502': '0042', '2504': '0321', '2505': '0324', '2510': '0327', '2512': '0158', '2514': '0319', '2515': '0162',
  '2517': '0117', '2518': '0124', '2520': '0207', '2529': '0017', '2530': '0475', '2531': '0489', '2537': '0549',
  '2538': '0687', '2552': '0598', '2553': '0597', '2576': '0222', '2579': '0220', '2580': '0229', '2581': '0190',
  '2583': '0311', '2584': '0285', '2589': '0351', '2591': '0355', '2593': '0404', '2594': '0388', '2595': '0387',
  '2596': '0406', '2597': '0407', '2598': '0420', '2599': '0427', '2600': '0363', '2602': '0090', '2604': '0091',
  '2605': '0109', '2606': '0092', '2614': '0659', '2615': '0259', '2624': '0409', '2632': '0397', '2633': '0401',
  '2636': '0432', '2639': '0533', '2640': '0860', '2645': '0296', '2657': '2656', '2671': '0761', '2676': '0088',
  '2678': '0151', '2680': '0343', '2683': '0082', '2690': '0355', '2692': '0061', '2693': '0106', '2695': '1413',
  '2696': '0231', '2697': '0283', '2752': '0781', '2794': '1160', '2822': '0602', '2832': '2831', '2881': '0662',
  '2953': '2954', '2965': '2964', '2973': '2972', '3024': '0991', '3029': '0082', '3033': '0126', '3038': '0148',
  '3041': '1630', '3045': '0157', '3046': '1261', '3047': '1722', '3049': '0169', '3050': '0171', '3054': '0178',
  '3065': '1643', '3066': '0219', '3069': '0239', '3070': '1728', '3071': '0276', '3074': '2401', '3083': '0391',
  '3087': '2404', '3101': '0587', '3115': '0814', '3255': '3997', '3262': '1163', '3340': '0432', '3341': '0336',
  '3421': '0394', '3427': '3335', '3428': '0310', '3429': '2292', '3431': '0437', '3447': '3448', '3549': '7384',
  '3592': '0031', '3594': '0116', '3595': '0123', '3597': '1205', '3598': '0218', '3599': '0251', '3604': '0474',
  '3611': '0597', '3612': '0598', '3613': '1037', '3615': '0673', '3618': '0752', '3620': '0765', '3646': '5873',
  '3753': '0595', '3754': '1047', '3760': '1452', '3764': '0315', '3800': '1243', '3817': '3556', '3842': '0983',
  '3894': '0432', '3895': '0674', '3897': '0498', '3902': '3322', '3932': '0257', '3973': '0409', '4019': '0872',
  '4037': '1311', '4267': '1482', '4268': '2110', '4280': '0250', '4284': '0457', '4289': '1403', '4301': '0669',
  '4316': '1813', '4319': '1398', '4320': '0794', '4321': '1796', '4508': '1494', '4514': '1777', '4525': '3574',
  '4643': '0459', '4645': '0630', '4743': '0315', '4774': '7385', '4778': '0872', '4808': '1163', '4811': '0715',
  '4975': '1163', '5119': '0300', '5177': '3769', '5213': '0630', '5251': '3469', '5252': '4580', '5268': '4688',
  '5330': '0375', '5722': '1063', '5734': '0459', '5937': '6006', '5964': '0180', '6036': '0238', '6484': '0375',
  '6556': '4397', '6697': '5854', '7002': '0748', '7003': '0757', '7069': '0122', '7071': '0579', '7113': '0433',
  '7157': '1246', '7253': '1053', '7839': '1243', '7892': '2188', '8062': '1811', '8372': '1059', '8971': '0711',
  '9609': '3322', '9739': '0201',
}
export const ANIM_3D = Object.fromEntries(Object.entries(BY_ANIM).flatMap(([anim, ids]) => ids.map(id => [id, anim])))
for (const [id, ref] of Object.entries(SAME_AS)) ANIM_3D[id] = ANIM_3D[ref]

// The player's id for a catalogue exercise, or null (custom exercises never have one).
export const anim3dOf = ex => (ex && !ex.custom && ANIM_3D[ex.id]) || null
