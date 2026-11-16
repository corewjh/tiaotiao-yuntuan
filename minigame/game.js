"use strict";
(() => {
  // data/levels.json
  var levels_default = { "0": [[90, 2288, 0, -1], [65, 2288, 0, 0], [27, 2270, 0, 0], [52, 2270, 0, 0], [0, 2231, 0, 0], [25, 2231, 0, 0], [51, 2190, 0, -12], [1, 2157, 0, 0], [26, 2157, 0, 0], [52, 2157, 0, 0], [77, 2157, 0, 0], [103, 2157, 0, 0], [61, 2144, 7, 0], [111, 2144, 7, 0], [7, 2144, 7, 0], [85, 2133, 7, 0], [32, 2133, 7, 0], [8, 2122, 7, 0], [110, 2122, 7, 0], [60, 2122, 7, 0], [0, 2112, 0, 0], [1, 2083, 0, 0], [26, 2083, 0, 0], [52, 2083, 0, 0], [77, 2083, 0, 0], [103, 2083, 0, 0], [52, 2070, 0, -10], [27, 2009, 0, 0], [2, 2009, 0, 0], [102, 2009, 0, 0], [52, 2009, 0, 0], [77, 2009, 0, 0], [33, 1997, 7, 0], [59, 1997, 7, 0], [84, 1997, 7, 0], [98, 1983, 0, 0], [54, 1958, 10, 76], [2, 1958, 10, 30], [27, 1950, 0, 0], [52, 1950, 0, 0], [2, 1950, 0, 0], [19, 1910, 3, 0], [24, 1893, 7, 0], [2, 1893, 7, 0], [45, 1892, 7, 0], [24, 1872, 7, 0], [2, 1872, 7, 0], [45, 1872, 7, 0], [1, 1851, 7, 0], [24, 1851, 7, 0], [45, 1851, 7, 0], [100, 1821, 0, 0], [25, 1821, 0, 0], [50, 1821, 0, 0], [75, 1821, 0, 0], [0, 1821, 0, 0], [5, 1787, 7, 0], [33, 1787, 7, 0], [58, 1780, 5, 0], [0, 1768, 10, 17], [25, 1757, 0, 0], [0, 1757, 0, 0], [23, 1730, 7, 0], [52, 1720, 0, 0], [77, 1720, 0, 0], [103, 1720, 0, 0], [23, 1710, 7, 0], [0, 1660, 0, 0], [25, 1660, 0, 0], [79, 1660, 3, 0], [104, 1660, 3, 0], [53, 1660, 3, 0], [0, 1629, 0, 0], [25, 1629, 0, 0], [76, 1610, 0, 0], [51, 1610, 0, 0], [101, 1610, 0, 0], [84, 1599, 7, 0], [108, 1599, 7, 0], [59, 1599, 7, 0], [84, 1587, 7, 0], [59, 1587, 7, 0], [108, 1587, 7, 0], [108, 1575, 7, 0], [59, 1575, 7, 0], [84, 1575, 7, 0], [25, 1571, 0, 0], [0, 1571, 0, 0], [19, 1558, 7, 0], [49, 1555, 10, 88], [27, 1547, 7, 0], [11, 1547, 7, 0], [5, 1535, 7, 0], [50, 1535, 0, 0], [75, 1535, 0, 0], [33, 1535, 7, 0], [44, 1487, 4, 0], [24, 1443, 10, 85], [59, 1432, 7, 0], [90, 1432, 7, 0], [28, 1432, 7, 0], [28, 1412, 7, 0], [58, 1412, 7, 0], [89, 1412, 7, 0], [28, 1392, 7, 0], [89, 1392, 7, 0], [58, 1392, 7, 0], [28, 1372, 7, 0], [58, 1372, 7, 0], [89, 1372, 7, 0], [28, 1352, 7, 0], [58, 1351, 7, 0], [89, 1351, 7, 0], [52, 1330, 0, 0], [27, 1330, 0, 0], [2, 1330, 0, 0], [77, 1330, 0, 0], [102, 1330, 0, 0], [46, 1295, 5, 0], [78, 1272, 0, 0], [103, 1272, 0, 0], [28, 1265, 10, 54], [105, 1252, 7, 0], [89, 1252, 7, 0], [89, 1242, 7, 0], [13, 1242, 0, 0], [105, 1242, 7, 0], [38, 1242, 0, 0], [65, 1206, 0, 0], [90, 1206, 0, 0], [90, 1171, 0, -2], [101, 1172, 6, 0], [27, 1130, 0, 0], [52, 1130, 0, 0], [59, 1116, 7, 0], [33, 1116, 7, 0], [45, 1102, 7, 0], [1, 1090, 0, 0], [26, 1090, 0, 0], [52, 1090, 0, 0], [77, 1090, 0, 0], [103, 1090, 0, 0], [52, 1042, 0, -11], [25, 999, 0, 0], [0, 999, 0, 0], [29, 986, 9, 0], [105, 959, 3, 0], [53, 959, 0, 0], [78, 959, 0, 0], [61, 945, 7, 0], [83, 944, 7, 0], [3, 932, 7, 0], [19, 932, 7, 0], [26, 923, 0, 0], [1, 923, 0, 0], [81, 921, 10, 54], [2, 891, 10, 80], [52, 881, 0, 0], [77, 881, 0, 0], [103, 881, 0, 0], [9, 866, 7, 0], [25, 866, 7, 0], [16, 857, 7, 0], [1, 844, 0, 0], [26, 844, 0, 0], [85, 844, 7, 0], [60, 844, 7, 0], [59, 833, 7, 0], [85, 832, 7, 0], [1, 810, 10, 58], [103, 802, 0, 0], [52, 802, 0, 0], [77, 802, 0, 0], [22, 785, 7, 0], [22, 774, 7, 0], [26, 765, 0, 0], [1, 765, 0, 0], [77, 739, 0, 0], [52, 739, 0, 0], [58, 724, 7, 0], [58, 714, 7, 0], [22, 707, 10, 1], [26, 700, 0, 0], [1, 700, 0, 0], [76, 700, 0, 0], [101, 700, 0, 0], [90, 677, 5, 0], [27, 657, 0, 0], [52, 657, 0, 0], [1, 639, 0, 0], [34, 623, 7, 0], [33, 612, 7, 0], [33, 602, 7, 0], [1, 591, 0, 0], [26, 591, 0, 0], [27, 567, 7, 0], [43, 567, 7, 0], [27, 555, 7, 0], [43, 555, 7, 0], [77, 548, 0, 0], [52, 548, 0, 0], [52, 519, 0, 0], [26, 519, 0, 0], [1, 519, 0, 0], [77, 519, 0, 0], [102, 518, 0, 0], [102, 484, 0, 0], [77, 453, 0, 0], [102, 453, 0, 0], [2, 434, 0, 0], [52, 434, 0, 0], [27, 434, 0, 0], [94, 433, 7, 0], [94, 421, 7, 0], [94, 409, 7, 0], [2, 375, 10, 29], [52, 371, 0, 0], [77, 371, 0, 0], [103, 371, 0, 0], [99, 356, 7, 0], [99, 346, 7, 0], [99, 335, 7, 0], [99, 324, 7, 0], [1, 311, 0, 0], [52, 311, 0, 0], [26, 311, 0, 0], [3, 278, 5, 0], [52, 248, 0, 0], [1, 248, 0, 0], [26, 248, 0, 0], [103, 248, 0, 0], [77, 248, 0, 0], [34, 226, 7, 0], [60, 226, 7, 0], [86, 226, 7, 0], [34, 212, 7, 0], [85, 212, 7, 0], [59, 212, 7, 0], [103, 190, 0, 0], [78, 190, 0, 0], [26, 190, 0, 0], [1, 190, 0, 0], [5, 179, 7, 0], [109, 178, 7, 0], [26, 156, 0, 0], [78, 156, 0, 0], [52, 156, 0, 0], [31, 145, 7, 0], [85, 144, 7, 0], [52, 124, 0, 0], [58, 112, 7, 0], [23, 92, 0, -5], [0, 92, 0, -5], [47, 92, 0, -5], [71, 92, 0, -5], [95, 92, 0, -5], [119, 92, 0, -5], [62, 92, 17, 0]], "2": [[90, 2288, 0, -1], [58, 2263, 0, 0], [37, 2236, 0, 0], [68, 2228, 7, 0], [68, 2216, 7, 0], [14, 2199, 0, 0], [39, 2199, 0, 0], [77, 2170, 0, 0], [52, 2170, 0, 0], [90, 2142, 0, 0], [60, 2132, 7, 0], [60, 2120, 7, 0], [10, 2110, 0, 0], [80, 2110, 1, 0], [35, 2110, 0, 0], [85, 2108, 18, 0], [12, 2091, 11, 64], [101, 2081, 0, 0], [108, 2062, 7, 0], [18, 2060, 7, 0], [52, 2054, 0, 0], [77, 2054, 0, 0], [108, 2050, 7, 0], [18, 2048, 7, 0], [90, 2016, 0, 0], [6, 1996, 3, 0], [36, 1996, 0, 0], [66, 1976, 0, 0], [11, 1968, 7, 0], [92, 1951, 0, 0], [11, 1951, 7, 0], [11, 1935, 7, 0], [32, 1933, 0, 0], [67, 1919, 0, 0], [92, 1919, 0, 0], [3, 1903, 0, 0], [30, 1886, 0, 0], [98, 1884, 7, 0], [56, 1860, 0, 0], [81, 1860, 0, 0], [2, 1837, 11, 64], [49, 1828, 4, 0], [64, 1804, 7, 0], [64, 1788, 7, 0], [64, 1772, 7, 0], [93, 1735, 8, 0], [74, 1650, 0, 0], [99, 1650, 0, 0], [91, 1588, 4, 0], [101, 1570, 7, 0], [101, 1554, 7, 0], [101, 1538, 7, 0], [58, 1505, 8, 0], [62, 1478, 11, 101], [100, 1444, 11, 69], [2, 1420, 0, 0], [27, 1420, 0, 0], [52, 1420, 0, 0], [9, 1398, 7, 0], [27, 1394, 7, 0], [44, 1387, 7, 0], [9, 1387, 7, 0], [27, 1381, 7, 0], [9, 1375, 7, 0], [2, 1360, 0, 0], [52, 1326, 0, 0], [77, 1326, 0, 0], [38, 1288, 0, 0], [94, 1280, 0, 0], [99, 1266, 7, 0], [99, 1254, 7, 0], [13, 1242, 0, 0], [90, 1234, 0, 0], [52, 1215, 0, 0], [98, 1196, 7, 0], [98, 1184, 7, 0], [90, 1171, 0, -2], [58, 1162, 7, 0], [101, 1172, 6, 0], [58, 1150, 7, 0], [27, 1129, 0, 0], [52, 1129, 0, 0], [76, 1104, 0, 0], [28, 1089, 0, 0], [3, 1089, 0, 0], [10, 1051, 7, 0], [77, 1042, 0, 0], [52, 1042, 0, 0], [10, 1038, 7, 0], [3, 1003, 0, 0], [9, 986, 9, 0], [52, 959, 0, 0], [27, 959, 0, 0], [59, 934, 7, 0], [24, 932, 0, 0], [59, 920, 7, 0], [32, 908, 7, 0], [102, 904, 0, 0], [50, 904, 11, 85], [1, 899, 0, 0], [32, 896, 7, 0], [110, 882, 7, 0], [78, 878, 1, 0], [21, 875, 0, 0], [46, 875, 0, 0], [8, 871, 7, 0], [110, 870, 7, 0], [8, 860, 7, 0], [54, 850, 11, 5], [102, 844, 0, 0], [51, 841, 0, 0], [85, 836, 7, 0], [1, 835, 0, 0], [85, 824, 7, 0], [1, 819, 11, 32], [26, 792, 0, 0], [1, 792, 0, 0], [85, 787, 4, 0], [1, 773, 0, 0], [97, 770, 7, 0], [97, 752, 7, 0], [18, 739, 11, 101], [97, 734, 7, 0], [18, 724, 0, 53], [97, 716, 7, 0], [26, 710, 7, 0], [97, 697, 7, 0], [26, 696, 7, 0], [52, 685, 0, 0], [97, 677, 7, 0], [97, 659, 7, 0], [2, 658, 11, 53], [102, 648, 0, 0], [77, 648, 0, 0], [26, 639, 0, 0], [83, 625, 1, 0], [88, 624, 18, 0], [34, 612, 7, 0], [89, 612, 7, 0], [103, 600, 0, 0], [89, 600, 7, 0], [34, 600, 7, 0], [26, 586, 0, 0], [51, 585, 0, 0], [99, 566, 11, 53], [52, 556, 0, 0], [77, 556, 0, 0], [34, 546, 7, 0], [110, 546, 7, 0], [110, 534, 7, 0], [34, 534, 7, 0], [77, 524, 0, 0], [98, 505, 1, 0], [74, 480, 0, 0], [66, 451, 0, 0], [41, 451, 0, 0], [98, 432, 0, 0], [52, 415, 0, 0], [106, 406, 7, 0], [106, 394, 7, 0], [14, 387, 0, 0], [60, 380, 7, 0], [98, 373, 0, 0], [60, 368, 7, 0], [105, 348, 11, 48], [14, 344, 0, 0], [91, 337, 5, 0], [91, 330, 5, 0], [91, 324, 5, 0], [52, 313, 0, 0], [24, 308, 7, 0], [24, 296, 7, 0], [83, 288, 0, 0], [24, 266, 0, 0], [88, 263, 7, 0], [88, 252, 7, 0], [83, 243, 0, 0], [26, 220, 0, 0], [0, 220, 0, 0], [91, 204, 7, 0], [91, 192, 7, 0], [77, 182, 0, 0], [0, 174, 0, 0], [75, 167, 11, 101], [52, 160, 0, 0], [102, 132, 0, 0], [6, 120, 0, 0], [0, 92, 0, -5], [47, 92, 0, -5], [71, 92, 0, -5], [95, 92, 0, -5], [23, 92, 0, -5], [119, 92, 0, -5], [62, 92, 17, 0]], "4": [[90, 2369, 0, -1], [52, 2342, 0, 0], [14, 2298, 0, 0], [80, 2286, 0, 0], [80, 2269, 7, 0], [96, 2269, 7, 0], [50, 2258, 0, 0], [14, 2258, 7, 0], [30, 2258, 7, 0], [14, 2234, 0, 0], [46, 2208, 5, 0], [52, 2190, 0, 0], [68, 2170, 7, 0], [52, 2170, 7, 0], [90, 2149, 0, 0], [25, 2134, 0, 0], [25, 2120, 12, 101], [90, 2104, 0, 0], [52, 2070, 0, -10], [89, 2070, 7, 0], [105, 2070, 7, 0], [90, 2039, 0, 0], [53, 2037, 7, 0], [69, 2037, 7, 0], [9, 2034, 1, 0], [12, 2033, 18, 0], [59, 2016, 1, 0], [64, 2015, 18, 0], [57, 1984, 5, 0], [90, 1980, 1, 0], [95, 1978, 18, 0], [5, 1975, 3, 0], [60, 1955, 1, 0], [64, 1953, 18, 0], [91, 1921, 0, 0], [41, 1911, 12, 5], [52, 1901, 0, 0], [1, 1896, 1, 0], [5, 1894, 18, 0], [24, 1870, 0, 0], [97, 1868, 0, 0], [0, 1837, 1, 0], [5, 1835, 18, 0], [27, 1814, 0, 0], [52, 1814, 0, 0], [77, 1814, 0, 0], [102, 1814, 0, 0], [52, 1798, 0, 0], [18, 1790, 7, 0], [2, 1790, 7, 0], [53, 1776, 12, 101], [0, 1772, 0, 0], [52, 1746, 2, 0], [57, 1745, 18, 0], [45, 1736, 5, 0], [84, 1732, 4, 0], [45, 1730, 5, 0], [45, 1725, 5, 0], [45, 1719, 5, 0], [98, 1712, 7, 0], [98, 1696, 7, 0], [11, 1694, 0, 0], [98, 1681, 7, 0], [17, 1680, 12, 80], [98, 1666, 7, 0], [98, 1652, 7, 0], [11, 1650, 0, 0], [90, 1640, 0, 0], [83, 1626, 5, 0], [48, 1625, 0, 0], [3, 1617, 0, 0], [72, 1614, 12, 101], [71, 1605, 0, 0], [113, 1591, 12, 53], [21, 1578, 2, 0], [26, 1576, 18, 0], [90, 1568, 0, 0], [42, 1564, 5, 0], [3, 1560, 0, 0], [92, 1524, 4, 0], [104, 1512, 7, 0], [104, 1500, 7, 0], [49, 1498, 3, 0], [9, 1498, 1, 0], [91, 1488, 5, 0], [91, 1482, 5, 0], [91, 1477, 5, 0], [56, 1472, 7, 0], [91, 1471, 5, 0], [91, 1466, 5, 0], [91, 1460, 5, 0], [56, 1456, 7, 0], [90, 1454, 5, 0], [76, 1440, 12, 106], [113, 1418, 12, 80], [52, 1408, 0, 0], [49, 1395, 5, 0], [97, 1394, 0, 0], [1, 1391, 0, 0], [68, 1383, 12, 106], [76, 1374, 1, 0], [91, 1362, 5, 0], [91, 1356, 5, 0], [91, 1350, 5, 0], [91, 1345, 5, 0], [91, 1339, 5, 0], [27, 1338, 0, 0], [91, 1334, 5, 0], [100, 1327, 0, 0], [53, 1313, 1, 0], [58, 1301, 7, 0], [58, 1291, 7, 0], [13, 1288, 0, 0], [58, 1281, 7, 0], [58, 1271, 7, 0], [100, 1269, 1, 0], [105, 1268, 18, 0], [36, 1249, 0, 0], [10, 1228, 5, 0], [61, 1210, 2, 0], [67, 1209, 18, 0], [100, 1203, 1, 0], [68, 1200, 7, 0], [67, 1188, 7, 0], [67, 1176, 7, 0], [90, 1171, 0, -2], [101, 1172, 6, 0], [36, 1127, 0, 0], [62, 1126, 0, 0], [90, 1126, 1, 0], [89, 1082, 7, 0], [105, 1082, 7, 0], [5, 1065, 0, 0], [30, 1065, 2, 0], [65, 1065, 1, 0], [36, 1064, 18, 0], [12, 1048, 1, 0], [18, 1035, 7, 0], [18, 1023, 7, 0], [65, 991, 2, 0], [40, 991, 2, 0], [80, 954, 0, 0], [4, 926, 12, 54], [102, 925, 0, 0], [108, 912, 9, 0], [80, 900, 12, 106], [51, 890, 0, 0], [96, 888, 5, 0], [2, 881, 0, 0], [28, 877, 12, 80], [117, 876, 7, 0], [101, 876, 7, 0], [83, 866, 0, 0], [66, 852, 7, 0], [50, 852, 7, 0], [112, 850, 12, 80], [51, 841, 0, 0], [18, 838, 7, 0], [2, 838, 7, 0], [10, 822, 12, 58], [99, 822, 7, 0], [83, 822, 7, 0], [69, 812, 0, 0], [8, 804, 0, 0], [93, 795, 12, 48], [0, 792, 5, 0], [90, 784, 1, 0], [1, 779, 12, 53], [49, 772, 7, 0], [65, 772, 7, 0], [112, 763, 12, 80], [14, 750, 7, 0], [30, 750, 7, 0], [52, 747, 0, 0], [2, 738, 12, 53], [106, 736, 7, 0], [90, 736, 7, 0], [14, 730, 0, 0], [110, 722, 12, 53], [8, 714, 5, 0], [103, 714, 0, 0], [51, 696, 12, 106], [52, 685, 0, 0], [69, 660, 7, 0], [53, 660, 7, 0], [90, 648, 0, 0], [26, 639, 0, 0], [90, 625, 7, 0], [106, 625, 7, 0], [101, 616, 0, 0], [26, 591, 0, 0], [77, 578, 0, 0], [26, 558, 7, 0], [42, 558, 7, 0], [72, 554, 5, 0], [52, 544, 0, 0], [93, 518, 7, 0], [77, 518, 7, 0], [98, 504, 0, 0], [22, 478, 0, 0], [74, 474, 0, 0], [22, 462, 12, 96], [98, 442, 0, 0], [67, 427, 5, 0], [24, 424, 7, 0], [40, 424, 7, 0], [52, 415, 0, 0], [77, 390, 1, 0], [14, 387, 0, 0], [98, 373, 0, 0], [14, 344, 0, 0], [75, 333, 0, 0], [52, 313, 0, 0], [32, 304, 7, 0], [16, 304, 7, 0], [101, 288, 0, 0], [24, 266, 0, 0], [117, 251, 7, 0], [101, 251, 7, 0], [77, 234, 0, 0], [0, 222, 0, 0], [52, 208, 0, 0], [19, 182, 0, 0], [87, 182, 0, 0], [52, 168, 12, 106], [52, 160, 1, 0], [46, 142, 5, 0], [98, 132, 0, 0], [6, 132, 0, 0], [53, 123, 7, 0], [69, 123, 7, 0], [53, 111, 7, 0], [69, 111, 7, 0], [95, 92, 0, -5], [23, 92, 0, -5], [0, 92, 0, -5], [47, 92, 0, -5], [71, 92, 0, -5], [119, 92, 0, -5], [62, 92, 17, 0]], "6": [[4, 2370, 0, -1], [52, 2342, 0, 0], [102, 2328, 0, 0], [8, 2310, 13, 68], [14, 2301, 0, 0], [111, 2301, 7, 0], [80, 2286, 0, 0], [111, 2286, 7, 0], [46, 2284, 13, 2], [27, 2260, 7, 0], [14, 2260, 7, 0], [50, 2258, 0, 0], [82, 2224, 3, 0], [14, 2222, 2, 0], [58, 2221, 7, 0], [19, 2221, 18, 0], [58, 2209, 7, 0], [22, 2192, 7, 0], [52, 2190, 0, 0], [22, 2180, 7, 0], [90, 2168, 13, 5], [62, 2160, 1, 0], [68, 2158, 18, 0], [90, 2135, 0, 0], [72, 2132, 7, 0], [72, 2120, 7, 0], [86, 2112, 0, 5], [29, 2084, 13, 101], [91, 2074, 1, 0], [98, 2062, 7, 0], [3, 2058, 0, 0], [98, 2050, 7, 0], [60, 2047, 2, 0], [66, 2046, 18, 0], [95, 2019, 3, 0], [-1, 2005, 4, 0], [96, 1984, 13, 5], [2, 1965, 13, 101], [67, 1951, 1, 0], [31, 1934, 13, 5], [90, 1914, 1, 0], [2, 1907, 1, 60], [1, 1894, 13, 26], [8, 1881, 7, 0], [8, 1871, 7, 0], [8, 1861, 7, 0], [76, 1851, 0, 5], [8, 1851, 7, 0], [0, 1837, 1, 0], [102, 1827, 0, 0], [23, 1821, 13, 80], [53, 1814, 7, 0], [66, 1814, 7, 0], [52, 1802, 0, 0], [60, 1757, 7, 0], [23, 1756, 0, 0], [60, 1745, 7, 0], [96, 1731, 13, 5], [62, 1715, 0, 0], [37, 1715, 0, 0], [21, 1689, 1, 0], [25, 1687, 18, 0], [54, 1672, 13, 5], [46, 1656, 7, 0], [46, 1644, 7, 0], [90, 1640, 0, 69], [75, 1626, 7, 0], [97, 1626, 7, 0], [71, 1605, 0, 5], [50, 1580, 1, 0], [3, 1560, 0, 0], [11, 1532, 7, 0], [43, 1523, 4, 0], [11, 1520, 7, 0], [30, 1491, 13, 57], [57, 1478, 13, 5], [36, 1465, 13, 57], [73, 1453, 13, 5], [34, 1439, 13, 57], [56, 1424, 13, 5], [34, 1408, 0, 0], [97, 1394, 0, 0], [106, 1366, 7, 0], [106, 1354, 7, 0], [1, 1346, 1, 106], [66, 1328, 7, 0], [53, 1328, 7, 0], [53, 1316, 0, 5], [13, 1288, 0, 0], [103, 1272, 0, 0], [21, 1248, 7, 0], [21, 1236, 7, 0], [90, 1234, 2, 0], [96, 1232, 18, 0], [27, 1215, 2, 0], [2, 1215, 2, 0], [32, 1214, 18, 0], [8, 1214, 18, 0], [98, 1196, 7, 0], [98, 1184, 7, 0], [90, 1171, 0, -2], [101, 1172, 6, 0], [35, 1131, 0, 0], [90, 1089, 1, 0], [42, 1089, 7, 0], [94, 1088, 18, 0], [42, 1077, 7, 0], [96, 1060, 7, 0], [90, 1025, 0, 4], [4, 1006, 0, 0], [11, 977, 9, 0], [80, 960, 0, 0], [24, 944, 0, 0], [86, 932, 7, 0], [102, 925, 0, 0], [1, 923, 2, 0], [6, 922, 18, 0], [86, 920, 7, 0], [45, 915, 1, 0], [36, 898, 13, 5], [110, 894, 7, 0], [51, 890, 0, 0], [110, 882, 7, 0], [2, 881, 0, 0], [110, 870, 7, 0], [83, 866, 0, 0], [16, 860, 7, 0], [2, 860, 7, 0], [54, 850, 13, 26], [51, 841, 1, 0], [93, 836, 7, 0], [93, 824, 7, 0], [20, 822, 13, 101], [69, 812, 0, 0], [8, 804, 1, 0], [58, 798, 7, 0], [58, 786, 7, 0], [90, 784, 1, 0], [14, 771, 2, 0], [19, 769, 18, 0], [95, 766, 13, 53], [90, 754, 0, 0], [16, 741, 7, 0], [29, 741, 7, 0], [51, 739, 13, 80], [13, 730, 0, 0], [89, 722, 13, 53], [103, 714, 0, 0], [22, 700, 7, 0], [112, 694, 7, 0], [22, 688, 7, 0], [52, 685, 0, 0], [112, 682, 7, 0], [29, 661, 13, 101], [90, 648, 0, 0], [26, 639, 0, 0], [101, 616, 0, 0], [34, 612, 7, 0], [34, 600, 7, 0], [26, 591, 0, 0], [109, 588, 7, 0], [77, 578, 0, 0], [109, 576, 7, 0], [80, 557, 13, 5], [85, 546, 7, 0], [34, 546, 7, 0], [52, 544, 0, 0], [34, 534, 7, 0], [85, 534, 7, 0], [46, 514, 5, 0], [98, 504, 0, 0], [22, 478, 0, 0], [103, 442, 0, 0], [78, 442, 0, 0], [0, 411, 0, 61], [106, 406, 7, 0], [106, 394, 7, 0], [103, 368, 0, 0], [78, 368, 0, 0], [96, 351, 7, 0], [82, 351, 7, 0], [52, 313, 0, 0], [103, 288, 0, 0], [24, 266, 0, 0], [88, 264, 7, 0], [88, 252, 7, 0], [82, 238, 2, 0], [86, 237, 18, 0], [26, 230, 13, 50], [0, 220, 0, 0], [91, 204, 7, 0], [91, 192, 7, 0], [52, 160, 1, 101], [6, 132, 0, 0], [103, 130, 0, 0], [95, 92, 0, -5], [23, 92, 0, -5], [0, 92, 0, -5], [47, 92, 0, -5], [71, 92, 0, -5], [119, 92, 0, -5], [62, 92, 17, 0]] };

  // data/trial_rise_level0.json
  var rows = [[90, 2288, 0, -1], [65, 2288, 0, 0], [27, 2270, 0, 0], [52, 2270, 0, 0], [0, 2231, 0, 0], [25, 2231, 0, 0], [51, 2190, 0, -12], [1, 2157, 0, 0], [26, 2157, 0, 0], [52, 2157, 0, 0], [77, 2157, 0, 0], [103, 2157, 0, 0], [61, 2144, 7, 0], [111, 2144, 7, 0], [7, 2144, 7, 0], [85, 2133, 7, 0], [32, 2133, 7, 0], [8, 2122, 7, 0], [110, 2122, 7, 0], [60, 2122, 7, 0], [0, 2112, 0, 0], [1, 2083, 0, 0], [26, 2083, 0, 0], [52, 2083, 0, 0], [77, 2083, 0, 0], [103, 2083, 0, 0], [52, 2070, 0, -10], [27, 2009, 0, 0], [2, 2009, 0, 0], [102, 2009, 0, 0], [52, 2009, 0, 0], [77, 2009, 0, 0], [33, 1997, 7, 0], [59, 1997, 7, 0], [84, 1997, 7, 0], [98, 1983, 0, 0], [54, 1958, 10, 76], [2, 1958, 10, 30], [27, 1950, 0, 0], [52, 1950, 0, 0], [2, 1950, 0, 0], [19, 1910, 3, 0], [24, 1893, 7, 0], [2, 1893, 7, 0], [45, 1892, 7, 0], [24, 1872, 7, 0], [2, 1872, 7, 0], [45, 1872, 7, 0], [1, 1851, 7, 0], [24, 1851, 7, 0], [45, 1851, 7, 0], [100, 1821, 0, 0], [25, 1821, 0, 0], [50, 1821, 0, 0], [75, 1821, 0, 0], [0, 1821, 0, 0], [5, 1787, 7, 0], [33, 1787, 7, 0], [58, 1780, 5, 0], [0, 1768, 10, 17], [25, 1757, 0, 0], [0, 1757, 0, 0], [23, 1730, 7, 0], [52, 1720, 0, 0], [77, 1720, 0, 0], [103, 1720, 0, 0], [23, 1710, 7, 0], [0, 1660, 0, 0], [25, 1660, 0, 0], [79, 1660, 3, 0], [104, 1660, 3, 0], [53, 1660, 3, 0], [0, 1629, 0, 0], [25, 1629, 0, 0], [76, 1610, 0, 0], [51, 1610, 0, 0], [101, 1610, 0, 0], [84, 1599, 7, 0], [108, 1599, 7, 0], [59, 1599, 7, 0], [84, 1587, 7, 0], [59, 1587, 7, 0], [108, 1587, 7, 0], [108, 1575, 7, 0], [59, 1575, 7, 0], [84, 1575, 7, 0], [25, 1571, 0, 0], [0, 1571, 0, 0], [19, 1558, 7, 0], [49, 1555, 10, 88], [27, 1547, 7, 0], [11, 1547, 7, 0], [5, 1535, 7, 0], [50, 1535, 0, 0], [75, 1535, 0, 0], [33, 1535, 7, 0], [44, 1487, 4, 0], [24, 1443, 10, 85], [59, 1432, 7, 0], [90, 1432, 7, 0], [28, 1432, 7, 0], [28, 1412, 7, 0], [58, 1412, 7, 0], [89, 1412, 7, 0], [28, 1392, 7, 0], [89, 1392, 7, 0], [58, 1392, 7, 0], [28, 1372, 7, 0], [58, 1372, 7, 0], [89, 1372, 7, 0], [28, 1352, 7, 0], [58, 1351, 7, 0], [89, 1351, 7, 0], [52, 1330, 0, 0], [27, 1330, 0, 0], [2, 1330, 0, 0], [77, 1330, 0, 0], [102, 1330, 0, 0], [46, 1295, 5, 0], [78, 1272, 0, 0], [103, 1272, 0, 0], [28, 1265, 10, 54], [105, 1252, 7, 0], [89, 1252, 7, 0], [89, 1242, 7, 0], [13, 1242, 0, 0], [105, 1242, 7, 0], [38, 1242, 0, 0], [65, 1206, 0, 0], [90, 1206, 0, 0], [101, 1172, 6, 0], [90, 1171, 0, -2], [27, 1130, 0, 0], [52, 1130, 0, 0], [59, 1116, 7, 0], [33, 1116, 7, 0], [45, 1102, 7, 0], [1, 1090, 0, 0], [26, 1090, 0, 0], [52, 1090, 0, 0], [77, 1090, 0, 0], [103, 1090, 0, 0], [52, 1042, 0, -11], [25, 999, 0, 0], [0, 999, 0, 0], [29, 986, 9, 0], [105, 959, 3, 0], [53, 959, 0, 0], [78, 959, 0, 0], [61, 945, 7, 0], [83, 944, 7, 0], [3, 932, 7, 0], [19, 932, 7, 0], [26, 923, 0, 0], [1, 923, 0, 0], [81, 921, 10, 54], [2, 891, 10, 80], [52, 881, 0, 0], [77, 881, 0, 0], [103, 881, 0, 0], [9, 866, 7, 0], [25, 866, 7, 0], [16, 857, 7, 0], [1, 844, 0, 0], [26, 844, 0, 0], [85, 844, 7, 0], [60, 844, 7, 0], [59, 833, 7, 0], [85, 832, 7, 0], [1, 810, 10, 58], [103, 802, 0, 0], [52, 802, 0, 0], [77, 802, 0, 0], [22, 785, 7, 0], [22, 774, 7, 0], [26, 765, 0, 0], [1, 765, 0, 0], [77, 739, 0, 0], [52, 739, 0, 0], [58, 724, 7, 0], [58, 714, 7, 0], [22, 707, 10, 1], [26, 700, 0, 0], [1, 700, 0, 0], [76, 700, 0, 0], [101, 700, 0, 0], [90, 677, 5, 0], [27, 657, 0, 0], [52, 657, 0, 0], [1, 639, 0, 0], [34, 623, 7, 0], [33, 612, 7, 0], [33, 602, 7, 0], [1, 591, 0, 0], [26, 591, 0, 0], [27, 567, 7, 0], [43, 567, 7, 0], [27, 555, 7, 0], [43, 555, 7, 0], [77, 548, 0, 0], [52, 548, 0, 0], [52, 519, 0, 0], [26, 519, 0, 0], [1, 519, 0, 0], [77, 519, 0, 0], [102, 518, 0, 0], [102, 484, 0, 0], [77, 453, 0, 0], [102, 453, 0, 0], [2, 434, 0, 0], [52, 434, 0, 0], [27, 434, 0, 0], [94, 433, 7, 0], [94, 421, 7, 0], [94, 409, 7, 0], [2, 375, 10, 29], [52, 371, 0, 0], [77, 371, 0, 0], [103, 371, 0, 0], [77, 338, 0, 0], [26, 338, 0, 0], [92, 314, 7, 0], [76, 314, 7, 0], [62, 303, 6, 0], [52, 302, 0, -3], [52, 262, 0, -4], [77, 262, 0, -4], [103, 262, 0, -4], [1, 262, 0, -4], [26, 262, 0, -4], [66, 248, 7, 0], [53, 248, 7, 0], [58, 236, 7, 0], [72, 236, 7, 0], [77, 224, 7, 0], [64, 224, 7, 0], [66, 212, 7, 0], [80, 212, 7, 0], [77, 200, 7, 0], [64, 200, 7, 0], [58, 188, 7, 0], [72, 188, 7, 0], [66, 176, 7, 0], [53, 176, 7, 0], [48, 164, 7, 0], [61, 164, 7, 0], [56, 152, 7, 0], [42, 152, 7, 0], [40, 140, 7, 0], [53, 140, 7, 0], [56, 128, 7, 0], [42, 128, 7, 0], [48, 116, 7, 0], [61, 116, 7, 0], [53, 104, 7, 0], [68, 104, 7, 0], [71, 92, 0, -5], [95, 92, 0, -5], [0, 92, 0, -5], [23, 92, 0, -5], [47, 92, 0, -5], [119, 92, 0, -5], [72, 46, 1, 0]];

  // minigame/src/core/constants.ts
  var TICK_MS = 60;
  var MAX_FRAME_STEPS = 5;
  var VIEW = 128;
  var CAMERA_LINE = 0.41;
  var ORIGINAL_WIDTH = 240;
  var ORIGINAL_HEIGHT = 320;
  var RISE_BOXES = [[28, 27], [28, 29], [29, 27]];
  var PLAYER_BOX_PIXELS = {
    standing: [[28, 36]],
    // q.java:472–476 and ac.java:112, default role's first frame.
    rise: RISE_BOXES,
    spring: RISE_BOXES,
    double: RISE_BOXES,
    autoRise: RISE_BOXES,
    boost: [[29, 36]],
    fall: [[29, 33]],
    hurt: [[35, 37]],
    dead: [[31, 33]]
  };
  var GRAVITY = 1;
  var FALL_CAP = 7;
  var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
  var TAKEOFF_SPEED_FRAMES = 2;
  var WALK = 2;
  var RUN = 4;
  var COAST_DECAY = 1;
  var COAST_INTERVAL = 2;
  var LAND_WINDOW = 8;
  var LAND_BASE = 2;
  var PLATFORM_OFFSET = 3;
  var PLATFORM_SINK_FRAMES = 3;
  var FINISH_LAND_OFFSET = 1;
  var AUTO_RISE_STEP = -5;
  var AUTO_RISE_CAMERA_END = VIEW / 4;
  var UNDERSIDE_BUFFER = 10;
  var OBJECT = {
    platform: 0,
    vanish: 1,
    spike: 2,
    spring: 3,
    boost: 4,
    ring: 5,
    checkpointFlag: 6,
    medal: 7,
    orb: 9,
    firstEnemy: 10,
    lastEnemy: 16,
    finishFlag: 17
  };
  var MARKER = { start: -1, checkpoint: -2, upperCheckpoint: -3, autoRise: -4, goal: -5 };
  var OBJECT_BOX_PIXELS = {
    0: [46, 18],
    1: [46, 18],
    2: [46, 18],
    3: [46, 18],
    4: [67, 20],
    5: [70, 20],
    7: [21, 21],
    9: [22, 22],
    10: [41, 38],
    11: [41, 35],
    12: [28, 26],
    13: [59, 37],
    14: [26, 52],
    15: [32, 37],
    16: [31, 47],
    17: [56, 68]
  };
  var PATROL_SPEED = 1;
  var PATROL_ABOVE_PX = 65;
  var VANISH_TICKS = 49;
  var VANISH_VISIBLE_TICKS = 3;
  var SPRING_PRESSED_TICKS = 3;
  var RING_BREAK_TICKS = 3;
  var RING_VERTICAL_PADDING = 6;
  var RING_POINTS = [[3, 1e3], [6, 800], [9, 600], [Infinity, 400]];
  var INVINCIBLE_TICKS = 160;
  var ENEMY_HIT_X = 3;
  var ENEMY_HIT_Y = -12;
  var ENEMY_HIT_GRAVITY = 2;
  var ENEMY_HIT_TURN = Math.PI;
  var BLINK_TICKS = 50;
  var HURT_SPEED = -6;
  var DEATH_SPEED = -13;
  var DEATH_MARGIN = 20;
  var MEDAL_LOSS = 10;
  var SMALL_SCATTER = 4;
  var INITIAL_LIVES = 3;
  var EXTRA_LIFE_MEDALS = 50;
  var EXTRA_LIFE_FLASH_FRAMES = 19;
  var HUD_FLASH_PERIOD = 4;
  var INVINCIBLE_FLASH_BELOW = 32;
  var INITIAL_SECONDS = 300;
  var TICKS_PER_SECOND = 16;
  var WARNING_SECONDS = 10;
  var MEDAL_POINTS = 100;
  var ENEMY_POINTS = 2e3;
  var TIME_BONUS_MAX = 12e3;
  var TIME_BONUS_PER_SECOND = 100;
  var FINISH_FRAMES = 33;
  var CHECKPOINT_CAMERA_LINE = 0.9;
  var COMBO_LABEL = { offset: 26, velocity: -20, gravity: 5, visible: 30 };
  var SCATTER = { min: 5, max: 60, slow: 6, fast: 12, precision: 100, margin: 30 };
  var JOYSTICK = {
    area: 136,
    radius: 55,
    knob: 22,
    horizontal: 0.35,
    jump: -0.55,
    rearm: -0.35,
    angle: Math.PI / 6
  };

  // minigame/src/core/effects.ts
  var screenX = (x) => Math.floor(x * ORIGINAL_WIDTH / VIEW);
  var screenY = (world2) => Math.floor(world2.player.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(world2.camera * ORIGINAL_HEIGHT / VIEW);
  function setComboLabel(world2, points) {
    const x = screenX(world2.player.x);
    const y = screenY(world2) - COMBO_LABEL.offset;
    world2.combo = { x, y, px: x, py: y, age: 0, vy: COMBO_LABEL.velocity, points };
  }
  function scatterMedals(world2, count) {
    const int = (min, max) => min + Math.floor(world2.random() * (max - min + 1));
    const x = screenX(world2.player.x);
    const y = screenY(world2);
    world2.coins = Array.from({ length: count }, () => {
      const distance = int(SCATTER.min, SCATTER.max);
      const rise = int(SCATTER.min, SCATTER.max);
      const speed = int(SCATTER.slow, SCATTER.fast);
      const middle = x + Math.trunc(distance / 2);
      const end = x + distance;
      const midSquare = x ** 2 - middle ** 2;
      const endSquare = x ** 2 - end ** 2;
      const b = Math.trunc(-rise * endSquare * SCATTER.precision / ((x - end) * midSquare - (x - middle) * endSquare));
      const a = Math.trunc((rise * SCATTER.precision - b * (x - middle)) / midSquare);
      const c = y * SCATTER.precision - a * x ** 2 - b * x;
      return { x, y, px: x, py: y, sampleX: x, speed, direction: int(0, 1) ? 1 : -1, a, b, c };
    });
  }
  function advanceEffects(world2) {
    const label = world2.combo;
    if (label) {
      label.py = label.y;
      label.y += label.vy;
      label.vy += COMBO_LABEL.gravity;
      label.age++;
      if (label.y > ORIGINAL_HEIGHT) {
        world2.combo = null;
        world2.medalChain = 0;
        world2.enemyChain = 0;
      }
    }
    for (const coin of world2.coins) {
      coin.px = coin.x;
      coin.py = coin.y;
      coin.y = Math.trunc((coin.a * coin.sampleX ** 2 + coin.b * coin.sampleX + coin.c) / SCATTER.precision);
      coin.sampleX += coin.speed;
      coin.x += coin.direction * coin.speed;
    }
    world2.coins = world2.coins.filter((coin) => coin.y < ORIGINAL_HEIGHT + SCATTER.margin);
  }

  // minigame/src/core/score.ts
  function addMedal(world2) {
    world2.medals++;
    world2.sounds.push("medal");
    const points = ++world2.medalChain * MEDAL_POINTS;
    world2.score += points;
    setComboLabel(world2, points);
    if (world2.medals >= EXTRA_LIFE_MEDALS && !world2.extraLifeAwarded) {
      world2.extraLifeAwarded = true;
      world2.extraLifeFlash = EXTRA_LIFE_FLASH_FRAMES;
      world2.lives++;
      world2.sounds.push("extra_life");
    }
  }
  function addEnemyScore(world2) {
    const points = ++world2.enemyChain * ENEMY_POINTS;
    world2.score += points;
    setComboLabel(world2, points);
  }
  function pointsForRing(distance) {
    return RING_POINTS.find(([limit]) => distance < limit)[1];
  }
  function scoreOnClear(processScore, medals, seconds) {
    const timeBonus = Math.max(0, TIME_BONUS_MAX - (INITIAL_SECONDS - seconds) * TIME_BONUS_PER_SECOND);
    return {
      processScore,
      medals,
      timeBonus,
      total: processScore + medals * MEDAL_POINTS + timeBonus,
      collectionComplete: medals >= EXTRA_LIFE_MEDALS,
      shownMedals: 0,
      shownTimeBonus: TIME_BONUS_MAX
    };
  }
  function advanceSettlement(score) {
    const rolling = isScoreRolling(score);
    score.shownTimeBonus = Math.max(score.timeBonus, score.shownTimeBonus - TIME_BONUS_PER_SECOND);
    score.shownMedals = Math.min(score.medals, score.shownMedals + 1);
    return rolling;
  }
  function isScoreRolling(score) {
    return score.shownTimeBonus > score.timeBonus || score.shownMedals < score.medals;
  }
  function fastForwardSettlement(score) {
    if (!isScoreRolling(score)) return null;
    score.shownTimeBonus = score.timeBonus;
    score.shownMedals = score.medals;
    return "score_roll";
  }

  // minigame/src/core/objects.ts
  var isPlatform = (type) => type >= OBJECT.platform && type <= OBJECT.spring;
  var isEnemy = (type) => type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy;
  function objectBox(type) {
    const [width, height] = OBJECT_BOX_PIXELS[type];
    return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
  }
  function createObjects(rows2) {
    return rows2.filter(([, , type]) => type === OBJECT.checkpointFlag || OBJECT_BOX_PIXELS[type] !== void 0).map(([x, y, type, param]) => ({
      x,
      y,
      px: x,
      py: y,
      type,
      param,
      startX: x,
      direction: param > x ? 1 : -1,
      age: 0,
      vanish: 0,
      sink: 0,
      breaks: 0,
      pressed: 0,
      used: false,
      consumed: false,
      flagRaisedAt: null,
      hit: null
    }));
  }
  function advanceObject(obj, camera) {
    obj.px = obj.x;
    obj.py = obj.y;
    if (obj.consumed) return;
    if (obj.breaks > 0 && --obj.breaks === 0) obj.consumed = true;
    if (obj.vanish > 0) obj.vanish--;
    if (obj.sink > 0) obj.sink--;
    if (obj.pressed > 0) obj.pressed--;
    const screenY2 = Math.floor(obj.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
    if (screenY2 > ORIGINAL_HEIGHT) {
      obj.consumed = true;
      return;
    }
    if (obj.type === OBJECT.checkpointFlag) return;
    if (obj.hit) {
      obj.x += obj.hit.vx;
      obj.y += obj.hit.vy;
      obj.hit.vy += ENEMY_HIT_GRAVITY;
      obj.hit.age++;
      return;
    }
    if (screenY2 < -OBJECT_BOX_PIXELS[obj.type][1] - PATROL_ABOVE_PX) return;
    obj.age++;
    if (obj.param <= 0 || !isPlatform(obj.type) && !isEnemy(obj.type)) return;
    obj.x += obj.direction * PATROL_SPEED;
    if (obj.x > Math.max(obj.param, obj.startX)) obj.direction = -1;
    else if (obj.x < Math.min(obj.param, obj.startX)) obj.direction = 1;
  }

  // minigame/src/core/player.ts
  function playerBox(player) {
    const frames = PLAYER_BOX_PIXELS[player.state];
    const [width, height] = frames[player.age % frames.length];
    return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
  }
  function canDoubleJump(player) {
    return player.state !== "standing" && player.state !== "autoRise" && player.state !== "hurt" && player.state !== "dead" && player.vy > JUMP.double && player.extraJumps < (player.invincible > 0 ? 2 : 1);
  }
  function startBounce(player, kind) {
    player.state = kind;
    player.vy = JUMP[kind];
    player.age = 0;
    player.extraJumps = 0;
    player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
    player.landed = kind !== "boost";
  }
  function spawnPlayer(x, y) {
    const player = {
      x,
      y,
      px: x,
      py: y,
      vx: 0,
      vy: 0,
      coast: 0,
      state: "rise",
      age: 0,
      heldGravity: 0,
      extraJumps: 0,
      invincible: 0,
      blink: 0,
      facing: x > VIEW / 2 ? -1 : 1,
      landed: false,
      previouslyLanded: false
    };
    startBounce(player, "rise");
    player.landed = false;
    return player;
  }
  function moveHorizontally(player, input, tick, jump) {
    const move = jump === "L" ? -WALK : jump === "R" ? WALK : input.pressR ? WALK : input.pressL ? -WALK : input.heldR ? RUN : input.heldL ? -RUN : player.coast;
    if (move !== 0) player.facing = move < 0 ? -1 : 1;
    const x = player.x + move;
    player.x = Math.max(0, Math.min(VIEW, x));
    player.vx = x <= 0 || x >= VIEW ? 0 : move;
    const decay = tick % COAST_INTERVAL === 0 ? COAST_DECAY : 0;
    player.coast = Math.sign(player.vx) * Math.max(0, Math.abs(player.vx) - decay);
  }
  function stepPlayer(player, input, tick) {
    player.px = player.x;
    player.py = player.y;
    player.previouslyLanded = player.landed;
    player.landed = false;
    player.age++;
    if (player.state === "standing") return false;
    const jump = canDoubleJump(player) ? input.pressJump : null;
    if (player.state !== "dead") moveHorizontally(player, input, tick, jump);
    if (player.state === "autoRise") {
      player.y += AUTO_RISE_STEP;
      return false;
    }
    if (jump !== null) {
      player.y += JUMP.double;
      player.vy = player.extraJumps > 0 ? JUMP.triple : JUMP.double;
      player.extraJumps++;
      player.heldGravity = 0;
      player.state = "double";
      player.age = 0;
      return true;
    }
    if (player.state === "hurt" || player.state === "dead") {
      player.vy = Math.min(FALL_CAP, player.vy + GRAVITY);
      player.y += player.vy;
    } else {
      if (player.vy >= 0 && player.state !== "fall") {
        player.state = "fall";
        player.age = 0;
      }
      player.y += player.vy;
      if (player.heldGravity > 0) player.heldGravity--;
      else player.vy = Math.min(FALL_CAP, player.vy + GRAVITY);
    }
    return false;
  }

  // minigame/src/core/collide.ts
  function enterDeath(world2) {
    const p = world2.player;
    if (p.state === "dead") return;
    p.state = "dead";
    p.vy = DEATH_SPEED;
    p.age = 0;
    p.vx = p.coast = p.blink = 0;
    world2.sounds.push("death");
  }
  function hurt(world2) {
    if (world2.medals === 0) {
      enterDeath(world2);
      return;
    }
    const p = world2.player;
    scatterMedals(world2, world2.medals >= MEDAL_LOSS ? MEDAL_LOSS : SMALL_SCATTER);
    world2.medals = Math.max(0, world2.medals - MEDAL_LOSS);
    p.state = "hurt";
    p.vy = HURT_SPEED;
    p.blink = BLINK_TICKS;
    p.age = 0;
    world2.sounds.push("hurt", "medal_scatter");
  }
  function land(world2, obj) {
    const p = world2.player;
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      world2.checkpoint = obj.param;
      const right = obj.x + objectBox(obj.type).width;
      const flag = world2.objects.find((item) => item.type === OBJECT.checkpointFlag && item.y === obj.y + 1 && item.x > obj.x && item.x <= right);
      if ((flag == null ? void 0 : flag.flagRaisedAt) === null) {
        flag.flagRaisedAt = world2.tick;
        world2.sounds.push("medal");
      }
    }
    if (world2.autoRiseLine !== null && obj.type === OBJECT.platform && obj.param === MARKER.goal && world2.result === "playing") {
      world2.result = "finishing";
      world2.sounds.push("clear");
    }
    if (obj.type === OBJECT.vanish) {
      obj.vanish = VANISH_TICKS;
      world2.sounds.push("vanish");
    }
    if (obj.type === OBJECT.spring) obj.pressed = SPRING_PRESSED_TICKS;
    if (world2.result === "finishing") {
      p.y = obj.y + FINISH_LAND_OFFSET;
      p.vx = p.vy = p.coast = 0;
      p.age = 0;
      p.state = "standing";
      return;
    }
    p.y = obj.y + PLATFORM_OFFSET + LAND_BASE;
    if (obj.type === OBJECT.spring) {
      startBounce(p, "spring");
      world2.sounds.push("spring");
    } else {
      obj.sink = PLATFORM_SINK_FRAMES;
      startBounce(p, "rise");
      world2.sounds.push("jump");
    }
  }
  function knock(world2, obj, halfPlayer) {
    const vx = world2.player.x < obj.x + halfPlayer ? ENEMY_HIT_X : -ENEMY_HIT_X;
    obj.hit = { age: 0, vx, vy: ENEMY_HIT_Y };
    addEnemyScore(world2);
    world2.sounds.push("enemy_hit");
  }
  function collide(world2) {
    const p = world2.player;
    for (const obj of world2.objects) {
      if (p.state === "dead") break;
      if (obj.consumed || obj.hit || obj.vanish > 0 || obj.type === OBJECT.finishFlag || obj.type === OBJECT.checkpointFlag) continue;
      const { width, height } = objectBox(obj.type);
      const box = playerBox(p);
      const quarter = box.width >> 2;
      const half = box.width >> 1;
      const inside = (margin) => p.x > obj.x - margin && p.x < obj.x + width + margin;
      const inLandingWindow = p.y > obj.y && p.y < obj.y + LAND_WINDOW;
      const head = p.y - box.height;
      const overlapsFromBelow = head > obj.y - UNDERSIDE_BUFFER && head < obj.y + height;
      const falling = p.state === "fall";
      const autoRising = p.state === "autoRise";
      const rising = !p.landed && !falling && !autoRising && p.state !== "standing" && p.state !== "hurt" && p.y < p.py;
      const invincible = p.invincible > 0;
      if (isPlatform(obj.type)) {
        if (autoRising) continue;
        if ((falling || p.state === "hurt") && inLandingWindow && inside(quarter)) {
          land(world2, obj);
        } else if (obj.type === OBJECT.spike && rising && p.blink === 0 && !invincible && inside(0) && overlapsFromBelow) {
          p.y = obj.y - LAND_BASE;
          world2.sounds.push("spike");
          hurt(world2);
        }
        continue;
      }
      if (obj.type === OBJECT.medal) {
        if (inside(half) && (falling && inLandingWindow || (rising || autoRising) && overlapsFromBelow)) {
          obj.consumed = true;
          addMedal(world2);
        }
      } else if (obj.type === OBJECT.orb) {
        if ((rising || autoRising || falling) && inside(half) && head < obj.y + height && p.y > obj.y) {
          obj.consumed = true;
          p.invincible = INVINCIBLE_TICKS;
          world2.sounds.push("inv_get");
        }
      } else if (obj.type === OBJECT.boost) {
        if (rising && inside(quarter) && overlapsFromBelow) {
          if (!obj.used && inside(0)) {
            obj.used = true;
            world2.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))));
          }
          p.y = obj.y - LAND_BASE;
          startBounce(p, "boost");
          world2.sounds.push("boost");
        }
      } else if (obj.type === OBJECT.ring) {
        if (!obj.used && inside(0) && p.y > obj.y - RING_VERTICAL_PADDING && p.y < obj.y + height + RING_VERTICAL_PADDING) {
          obj.used = true;
          obj.breaks = RING_BREAK_TICKS;
          world2.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))));
          world2.sounds.push("ring_score");
        }
      } else if (isEnemy(obj.type) && inside(quarter)) {
        if (rising && overlapsFromBelow || falling && inLandingWindow && invincible) {
          knock(world2, obj, half);
        } else if (falling && inLandingWindow) {
          p.y = obj.y + LAND_BASE;
          hurt(world2);
        }
      }
    }
  }

  // minigame/src/core/world.ts
  function playerAtMarker(objects, marker) {
    const platform2 = objects.find((obj) => obj.type === OBJECT.platform && obj.param === marker);
    if (!platform2) throw new Error(`Missing starting/checkpoint platform with marker ${marker}`);
    const { width } = objectBox(platform2.type);
    return spawnPlayer(platform2.x + Math.floor(width / 2), platform2.y + LAND_BASE);
  }
  function createWorld(rows2, random = Math.random) {
    var _a2, _b2, _c;
    const objects = createObjects(rows2);
    const player = playerAtMarker(objects, MARKER.start);
    const goal = (_a2 = objects.find((obj) => obj.type === OBJECT.platform && obj.param === MARKER.goal)) == null ? void 0 : _a2.y;
    if (goal === void 0) throw new Error("Missing finish row");
    const autoRiseLine = (_c = (_b2 = objects.find((obj) => obj.type === OBJECT.platform && obj.param === MARKER.autoRise)) == null ? void 0 : _b2.y) != null ? _c : null;
    const camera = Math.max(0, player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
    return {
      rows: rows2,
      objects,
      player,
      random,
      goal,
      autoRiseLine,
      autoRiseUsed: false,
      camera,
      previousCamera: camera,
      tick: 0,
      paused: false,
      checkpoint: MARKER.start,
      result: "playing",
      lives: INITIAL_LIVES,
      medals: 0,
      seconds: INITIAL_SECONDS,
      score: 0,
      finishFrames: 0,
      settlement: null,
      medalChain: 0,
      enemyChain: 0,
      extraLifeAwarded: false,
      extraLifeFlash: 0,
      combo: null,
      coins: [],
      sounds: []
    };
  }
  function loseLife(world2) {
    world2.extraLifeAwarded = false;
    if (--world2.lives === 0) {
      world2.result = "gameover";
      world2.sounds.push("gameover");
      return;
    }
    world2.objects = createObjects(world2.rows);
    world2.player = playerAtMarker(world2.objects, world2.checkpoint);
    world2.camera = Math.max(0, world2.player.y - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE);
    world2.previousCamera = world2.camera;
    world2.medals = world2.score = world2.medalChain = world2.enemyChain = 0;
    world2.coins = [];
    world2.combo = null;
    world2.seconds = INITIAL_SECONDS;
    world2.extraLifeFlash = 0;
    world2.autoRiseUsed = false;
    world2.finishFrames = 0;
    world2.result = "playing";
  }
  function stepWorld(world2, input) {
    world2.sounds.length = 0;
    if (world2.paused) return;
    if (world2.settlement) {
      if (advanceSettlement(world2.settlement)) world2.sounds.push("score_roll");
      return;
    }
    if (world2.result === "gameover") return;
    const finishing = world2.result === "finishing";
    world2.tick++;
    world2.previousCamera = world2.camera;
    const p = world2.player;
    if (p.invincible > 0) p.invincible--;
    if (p.blink > 0) p.blink--;
    if (world2.extraLifeFlash > 0) world2.extraLifeFlash--;
    advanceEffects(world2);
    for (const obj of world2.objects) advanceObject(obj, world2.camera);
    if (!finishing && world2.tick % TICKS_PER_SECOND === 0 && world2.seconds > 0) {
      world2.seconds--;
      if (world2.seconds === 0 && p.state !== "dead") {
        p.px = p.x;
        p.py = p.y;
        p.landed = p.previouslyLanded = false;
        enterDeath(world2);
        return;
      }
      if (world2.seconds > 0 && world2.seconds < WARNING_SECONDS && p.state !== "dead") {
        world2.sounds.push("time_warn");
      }
    }
    if (stepPlayer(p, input, world2.tick)) world2.sounds.push("double_jump");
    if (p.state === "dead") {
      if (p.vy === FALL_CAP && p.y > world2.camera + VIEW + DEATH_MARGIN) {
        loseLife(world2);
        return;
      }
    } else {
      collide(world2);
      if (world2.player.state !== "dead") {
        if (p.state === "autoRise") {
          if (world2.camera <= AUTO_RISE_CAMERA_END) {
            p.state = "fall";
            p.age = p.heldGravity = 0;
          }
        } else if (!finishing && world2.autoRiseLine === null && p.y < world2.goal) {
          world2.result = "finishing";
          world2.sounds.push("clear");
        } else if (!finishing && world2.autoRiseLine !== null && !world2.autoRiseUsed && p.py >= world2.autoRiseLine && p.y < world2.autoRiseLine && p.y > world2.goal) {
          p.state = "autoRise";
          p.age = 0;
          p.landed = false;
          world2.autoRiseUsed = true;
        }
        world2.camera = Math.max(0, Math.min(world2.camera, p.y - VIEW * CAMERA_LINE));
        if (p.y > world2.camera + VIEW + DEATH_MARGIN) enterDeath(world2);
      }
    }
    if (finishing && ++world2.finishFrames === FINISH_FRAMES) {
      world2.result = "clear";
      world2.settlement = scoreOnClear(world2.score, world2.medals, world2.seconds);
    }
  }

  // minigame/src/input/joystick.ts
  var Joystick = class {
    constructor() {
      this.id = null;
      this.x = 0;
      this.y = 0;
      this.dx = 0;
      this.dy = 0;
      this.armed = true;
      this.direction = null;
    }
    get heldL() {
      return this.dx < -JOYSTICK.horizontal;
    }
    get heldR() {
      return this.dx > JOYSTICK.horizontal;
    }
    start(id, x, y) {
      if (this.id !== null) return;
      this.id = id;
      this.x = x;
      this.y = y;
    }
    move(id, x, y) {
      if (id !== this.id) return null;
      const dx = x - this.x;
      const dy = y - this.y;
      const range = Math.max(JOYSTICK.radius, Math.hypot(dx, dy));
      this.dx = dx / range;
      this.dy = dy / range;
      if (this.dy > JOYSTICK.rearm) {
        this.armed = true;
        this.direction = null;
      }
      if (!this.armed || this.dy >= JOYSTICK.jump) return null;
      this.armed = false;
      const angle = Math.atan2(this.dx, -this.dy);
      this.direction = angle < -JOYSTICK.angle ? "L" : angle > JOYSTICK.angle ? "R" : "M";
      return this.direction;
    }
    end(id = this.id) {
      if (id !== this.id) return;
      this.id = null;
      this.dx = this.dy = 0;
      this.direction = null;
      this.armed = true;
    }
  };

  // minigame/src/input/keyboard.ts
  var KEYS = {
    KeyA: "left",
    ArrowLeft: "left",
    Digit4: "left",
    Numpad4: "left",
    KeyD: "right",
    ArrowRight: "right",
    Digit6: "right",
    Numpad6: "right",
    KeyQ: "L",
    Digit1: "L",
    Numpad1: "L",
    KeyW: "M",
    Digit2: "M",
    Numpad2: "M",
    Space: "M",
    ArrowUp: "M",
    KeyE: "R",
    Digit3: "R",
    Numpad3: "R"
  };
  var KEY_NUMBERS = {
    32: "Space",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    65: "KeyA",
    68: "KeyD",
    69: "KeyE",
    81: "KeyQ",
    87: "KeyW"
  };
  function code(event) {
    var _a2, _b2, _c;
    if (event.code && KEYS[event.code]) return event.code;
    const key = (_a2 = event.key) != null ? _a2 : "";
    if (key === " ") return "Space";
    if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
    if (/^[1-6]$/.test(key)) return `Digit${key}`;
    if (KEYS[key]) return key;
    const number = (_b2 = event.keyCode) != null ? _b2 : 0;
    if (number >= 49 && number <= 54) return `Digit${number - 48}`;
    if (number >= 97 && number <= 102) return `Numpad${number - 96}`;
    return (_c = KEY_NUMBERS[number]) != null ? _c : "";
  }
  var Keyboard = class {
    constructor() {
      this.down = /* @__PURE__ */ new Set();
    }
    get heldL() {
      return [...this.down].some((key) => KEYS[key] === "left" || KEYS[key] === "L");
    }
    get heldR() {
      return [...this.down].some((key) => KEYS[key] === "right" || KEYS[key] === "R");
    }
    press(event) {
      const key = code(event);
      const action = KEYS[key];
      if (!action || this.down.has(key)) return null;
      this.down.add(key);
      return action === "left" || action === "right" ? null : action;
    }
    release(event) {
      this.down.delete(code(event));
    }
    reset() {
      this.down.clear();
    }
  };

  // minigame/src/input/controller.ts
  var Controller = class {
    constructor() {
      this.joystick = new Joystick();
      this.keyboard = new Keyboard();
      this.pressL = false;
      this.pressR = false;
      this.pressJump = null;
    }
    get heldL() {
      return this.joystick.heldL || this.keyboard.heldL;
    }
    get heldR() {
      return this.joystick.heldR || this.keyboard.heldR;
    }
    latch(update) {
      const left = this.heldL;
      const right = this.heldR;
      const jump = update();
      this.pressL || (this.pressL = !left && this.heldL);
      this.pressR || (this.pressR = !right && this.heldR);
      this.pressJump = jump != null ? jump : this.pressJump;
    }
    move(id, x, y) {
      this.latch(() => this.joystick.move(id, x, y));
    }
    keyDown(event) {
      this.latch(() => this.keyboard.press(event));
    }
    keyUp(event) {
      this.keyboard.release(event);
    }
    take() {
      const snapshot = {
        heldL: this.heldL,
        heldR: this.heldR,
        pressL: this.pressL,
        pressR: this.pressR,
        pressJump: this.pressJump
      };
      this.clearPresses();
      return snapshot;
    }
    reset() {
      this.joystick.end();
      this.keyboard.reset();
      this.clearPresses();
    }
    clearPresses() {
      this.pressL = this.pressR = false;
      this.pressJump = null;
    }
  };

  // minigame/src/platform/wx.ts
  var platform = wx;
  function useDevKeyboard() {
    var _a2, _b2, _c;
    const device = (_b2 = (_a2 = platform.getDeviceInfo) == null ? void 0 : _a2.call(platform)) != null ? _b2 : platform.getSystemInfoSync();
    const version = (_c = platform.getAccountInfoSync) == null ? void 0 : _c.call(platform).miniProgram.envVersion;
    return device.platform === "devtools" && (version === void 0 || version === "develop");
  }

  // minigame/src/platform/audio.ts
  var SFX_POOL_SIZE = 8;
  var MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"];
  var MUSIC_KEY = "musicEnabled";
  function createAudio() {
    const bgm = platform.createInnerAudioContext();
    bgm.src = "audio/bgm_morning.mp3";
    bgm.loop = true;
    bgm.volume = 0.55;
    let musicEnabled = platform.getStorageSync(MUSIC_KEY) !== false;
    const voices = Array.from({ length: SFX_POOL_SIZE }, () => {
      const audio2 = platform.createInnerAudioContext();
      const voice = { audio: audio2, busy: false, order: 0 };
      audio2.onEnded(() => {
        voice.busy = false;
      });
      audio2.onError(() => {
        voice.busy = false;
      });
      return voice;
    });
    let serial = 0;
    let medal = 0;
    return {
      get musicEnabled() {
        return musicEnabled;
      },
      startMusic() {
        if (musicEnabled) bgm.play();
      },
      toggleMusic() {
        musicEnabled = !musicEnabled;
        platform.setStorageSync(MUSIC_KEY, musicEnabled);
        if (musicEnabled) bgm.play();
        else bgm.pause();
      },
      stopEffects() {
        for (const voice of voices) {
          if (voice.busy) voice.audio.stop();
          voice.busy = false;
        }
      },
      play(sound) {
        var _a2, _b2;
        const file = sound === "medal" ? MEDAL_VARIANTS[medal++ % MEDAL_VARIANTS.length] : sound === "score_roll" ? "score_tick" : sound;
        const src = `audio/sfx_${file}.mp3`;
        const voice = (_b2 = (_a2 = voices.find((v) => !v.busy && v.audio.src === src)) != null ? _a2 : voices.find((v) => !v.busy)) != null ? _b2 : voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
        if (voice.busy) voice.audio.stop();
        if (voice.audio.src !== src) voice.audio.src = src;
        voice.busy = true;
        voice.order = ++serial;
        voice.audio.play();
      }
    };
  }

  // minigame/assets/atlas_main.json
  var atlas_main_default = {
    image: "atlas_main.png",
    size: [
      512,
      1008
    ],
    frames: {
      player_rise_0: {
        rect: {
          x: 2,
          y: 2,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_rise_1: {
        rect: {
          x: 100,
          y: 2,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_fall_0: {
        rect: {
          x: 198,
          y: 2,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_fall_1: {
        rect: {
          x: 296,
          y: 2,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_land: {
        rect: {
          x: 394,
          y: 2,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_dbl_0: {
        rect: {
          x: 2,
          y: 116,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_dbl_1: {
        rect: {
          x: 100,
          y: 116,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_dbl_2: {
        rect: {
          x: 198,
          y: 116,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_hurt: {
        rect: {
          x: 296,
          y: 116,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_dead: {
        rect: {
          x: 394,
          y: 116,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      player_inv: {
        rect: {
          x: 2,
          y: 230,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      plat_normal: {
        rect: {
          x: 100,
          y: 230,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      ring_boost: {
        rect: {
          x: 246,
          y: 230,
          w: 144,
          h: 56
        },
        anchor: {
          x: 72,
          y: 28
        }
      },
      medal_0: {
        rect: {
          x: 392,
          y: 230,
          w: 48,
          h: 64
        },
        anchor: {
          x: 24,
          y: 32
        }
      },
      medal_1: {
        rect: {
          x: 442,
          y: 230,
          w: 48,
          h: 64
        },
        anchor: {
          x: 24,
          y: 32
        }
      },
      medal_2: {
        rect: {
          x: 2,
          y: 344,
          w: 48,
          h: 64
        },
        anchor: {
          x: 24,
          y: 32
        }
      },
      fx_star_0: {
        rect: {
          x: 52,
          y: 344,
          w: 32,
          h: 32
        },
        anchor: {
          x: 16,
          y: 16
        }
      },
      plat_move: {
        rect: {
          x: 86,
          y: 344,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_vanish: {
        rect: {
          x: 232,
          y: 344,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_vanish_0: {
        rect: {
          x: 2,
          y: 410,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_vanish_1: {
        rect: {
          x: 148,
          y: 410,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_vanish_2: {
        rect: {
          x: 294,
          y: 410,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_spike: {
        rect: {
          x: 2,
          y: 460,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      plat_spring_0: {
        rect: {
          x: 148,
          y: 460,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 9
        }
      },
      plat_spring_1: {
        rect: {
          x: 294,
          y: 460,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 9
        }
      },
      plat_spring_2: {
        rect: {
          x: 2,
          y: 510,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 9
        }
      },
      plat_goal: {
        rect: {
          x: 148,
          y: 510,
          w: 144,
          h: 48
        },
        anchor: {
          x: 72,
          y: 0
        }
      },
      ring_score: {
        rect: {
          x: 294,
          y: 510,
          w: 144,
          h: 56
        },
        anchor: {
          x: 72,
          y: 28
        }
      },
      ring_score_break_0: {
        rect: {
          x: 2,
          y: 568,
          w: 144,
          h: 56
        },
        anchor: {
          x: 72,
          y: 28
        }
      },
      ring_score_break_1: {
        rect: {
          x: 148,
          y: 568,
          w: 144,
          h: 56
        },
        anchor: {
          x: 72,
          y: 28
        }
      },
      ring_score_break_2: {
        rect: {
          x: 294,
          y: 568,
          w: 144,
          h: 56
        },
        anchor: {
          x: 72,
          y: 28
        }
      },
      orb_inv: {
        rect: {
          x: 440,
          y: 568,
          w: 60,
          h: 80
        },
        anchor: {
          x: 30,
          y: 40
        }
      },
      flag_goal: {
        rect: {
          x: 2,
          y: 650,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      fx_star_1: {
        rect: {
          x: 100,
          y: 650,
          w: 32,
          h: 32
        },
        anchor: {
          x: 16,
          y: 16
        }
      },
      fx_star_2: {
        rect: {
          x: 134,
          y: 650,
          w: 32,
          h: 32
        },
        anchor: {
          x: 16,
          y: 16
        }
      },
      fx_spark: {
        rect: {
          x: 168,
          y: 650,
          w: 56,
          h: 48
        },
        anchor: {
          x: 28,
          y: 24
        }
      },
      fx_dust: {
        rect: {
          x: 226,
          y: 650,
          w: 64,
          h: 36
        },
        anchor: {
          x: 32,
          y: 18
        }
      },
      fx_score_bg: {
        rect: {
          x: 292,
          y: 650,
          w: 96,
          h: 40
        },
        anchor: {
          x: 48,
          y: 20
        }
      },
      player_rise_2: {
        rect: {
          x: 390,
          y: 650,
          w: 96,
          h: 112
        },
        anchor: {
          x: 48,
          y: 112
        }
      },
      obj_flag_low_0: {
        rect: {
          x: 2,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_low_1: {
        rect: {
          x: 78,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_low_2: {
        rect: {
          x: 154,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_raise_0: {
        rect: {
          x: 230,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_raise_1: {
        rect: {
          x: 306,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_raise_2: {
        rect: {
          x: 382,
          y: 764,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_raise_3: {
        rect: {
          x: 2,
          y: 886,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_high_0: {
        rect: {
          x: 78,
          y: 886,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_high_1: {
        rect: {
          x: 154,
          y: 886,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      obj_flag_high_2: {
        rect: {
          x: 230,
          y: 886,
          w: 74,
          h: 120
        },
        anchor: {
          x: 9,
          y: 120
        }
      },
      fx_coin: {
        rect: {
          x: 392,
          y: 230,
          w: 48,
          h: 64
        },
        anchor: {
          x: 24,
          y: 32
        }
      }
    }
  };

  // minigame/assets/atlas_enemies.json
  var atlas_enemies_default = {
    image: "atlas_enemies.png",
    size: [
      512,
      330
    ],
    frames: {
      enemy10_0: {
        rect: {
          x: 2,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy10_1: {
        rect: {
          x: 76,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy10_hit: {
        rect: {
          x: 150,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy11_0: {
        rect: {
          x: 224,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy11_1: {
        rect: {
          x: 298,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy11_hit: {
        rect: {
          x: 372,
          y: 2,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy12_0: {
        rect: {
          x: 2,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy12_1: {
        rect: {
          x: 76,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy12_hit: {
        rect: {
          x: 150,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy13_0: {
        rect: {
          x: 224,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy13_1: {
        rect: {
          x: 298,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy13_hit: {
        rect: {
          x: 372,
          y: 84,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy14_0: {
        rect: {
          x: 2,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy14_1: {
        rect: {
          x: 76,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy14_hit: {
        rect: {
          x: 150,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy15_0: {
        rect: {
          x: 224,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy15_1: {
        rect: {
          x: 298,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy15_hit: {
        rect: {
          x: 372,
          y: 166,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy16_0: {
        rect: {
          x: 2,
          y: 248,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy16_1: {
        rect: {
          x: 76,
          y: 248,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      },
      enemy16_hit: {
        rect: {
          x: 150,
          y: 248,
          w: 72,
          h: 80
        },
        anchor: {
          x: 36,
          y: 40
        }
      }
    }
  };

  // minigame/assets/atlas_ui.json
  var atlas_ui_default = {
    image: "atlas_ui.png",
    size: [
      768,
      1974
    ],
    frames: {
      ui_icon_pause: {
        rect: {
          x: 2,
          y: 2,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_btn_primary: {
        rect: {
          x: 52,
          y: 2,
          w: 216,
          h: 72
        },
        anchor: {
          x: 108,
          y: 36
        },
        slice: {
          left: 40,
          top: 22,
          right: 40,
          bottom: 22
        }
      },
      ui_btn_secondary: {
        rect: {
          x: 270,
          y: 2,
          w: 216,
          h: 72
        },
        anchor: {
          x: 108,
          y: 36
        },
        slice: {
          left: 40,
          top: 22,
          right: 40,
          bottom: 22
        }
      },
      ui_panel: {
        rect: {
          x: 2,
          y: 76,
          w: 384,
          h: 256
        },
        anchor: {
          x: 192,
          y: 128
        },
        slice: {
          left: 56,
          top: 54,
          right: 56,
          bottom: 54
        }
      },
      ui_icon_medal: {
        rect: {
          x: 388,
          y: 76,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_icon_life: {
        rect: {
          x: 438,
          y: 76,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_icon_time: {
        rect: {
          x: 488,
          y: 76,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_joy_base: {
        rect: {
          x: 538,
          y: 76,
          w: 128,
          h: 128
        },
        anchor: {
          x: 64,
          y: 64
        }
      },
      ui_joy_knob: {
        rect: {
          x: 668,
          y: 76,
          w: 64,
          h: 64
        },
        anchor: {
          x: 32,
          y: 32
        }
      },
      ui_joy_dir_left: {
        rect: {
          x: 2,
          y: 334,
          w: 36,
          h: 36
        },
        anchor: {
          x: 18,
          y: 18
        }
      },
      ui_joy_dir_center: {
        rect: {
          x: 40,
          y: 334,
          w: 36,
          h: 36
        },
        anchor: {
          x: 18,
          y: 18
        }
      },
      ui_joy_dir_right: {
        rect: {
          x: 78,
          y: 334,
          w: 36,
          h: 36
        },
        anchor: {
          x: 18,
          y: 18
        }
      },
      ui_lock: {
        rect: {
          x: 116,
          y: 334,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_star: {
        rect: {
          x: 166,
          y: 334,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_icon_music_on: {
        rect: {
          x: 216,
          y: 334,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_progress_track: {
        rect: {
          x: 266,
          y: 334,
          w: 30,
          h: 512
        },
        anchor: {
          x: 15,
          y: 0
        }
      },
      ui_progress_fill: {
        rect: {
          x: 298,
          y: 334,
          w: 20,
          h: 502
        },
        anchor: {
          x: 10,
          y: 0
        }
      },
      ui_progress_marker: {
        rect: {
          x: 320,
          y: 334,
          w: 42,
          h: 38
        },
        anchor: {
          x: 21,
          y: 19
        }
      },
      ui_inv_track: {
        rect: {
          x: 364,
          y: 334,
          w: 384,
          h: 20
        },
        anchor: {
          x: 192,
          y: 0
        }
      },
      ui_inv_fill: {
        rect: {
          x: 2,
          y: 848,
          w: 374,
          h: 12
        },
        anchor: {
          x: 187,
          y: 0
        }
      },
      ui_icon_music_off: {
        rect: {
          x: 378,
          y: 848,
          w: 48,
          h: 48
        },
        anchor: {
          x: 24,
          y: 24
        }
      },
      ui_title_start: {
        rect: {
          x: 428,
          y: 848,
          w: 334,
          h: 88
        },
        anchor: {
          x: 167,
          y: 44
        }
      },
      ui_rules_card: {
        rect: {
          x: 2,
          y: 938,
          w: 672,
          h: 204
        },
        anchor: {
          x: 336,
          y: 102
        }
      },
      ui_pause_panel: {
        rect: {
          x: 2,
          y: 1144,
          w: 384,
          h: 256
        },
        anchor: {
          x: 192,
          y: 128
        },
        slice: {
          left: 58,
          top: 58,
          right: 58,
          bottom: 58
        }
      },
      ui_bubble: {
        rect: {
          x: 388,
          y: 1144,
          w: 84,
          h: 84
        },
        anchor: {
          x: 42,
          y: 42
        }
      },
      txt_start: {
        rect: {
          x: 474,
          y: 1144,
          w: 214,
          h: 56
        },
        anchor: {
          x: 107,
          y: 28
        }
      },
      txt_move: {
        rect: {
          x: 2,
          y: 1402,
          w: 112,
          h: 38
        },
        anchor: {
          x: 56,
          y: 19
        }
      },
      txt_move_detail: {
        rect: {
          x: 116,
          y: 1402,
          w: 70,
          h: 36
        },
        anchor: {
          x: 35,
          y: 18
        }
      },
      txt_up: {
        rect: {
          x: 188,
          y: 1402,
          w: 112,
          h: 38
        },
        anchor: {
          x: 56,
          y: 19
        }
      },
      txt_up_detail: {
        rect: {
          x: 302,
          y: 1402,
          w: 104,
          h: 36
        },
        anchor: {
          x: 52,
          y: 18
        }
      },
      txt_collect: {
        rect: {
          x: 408,
          y: 1402,
          w: 176,
          h: 38
        },
        anchor: {
          x: 88,
          y: 19
        }
      },
      txt_collect_detail: {
        rect: {
          x: 586,
          y: 1402,
          w: 130,
          h: 36
        },
        anchor: {
          x: 65,
          y: 18
        }
      },
      txt_choose: {
        rect: {
          x: 2,
          y: 1442,
          w: 230,
          h: 66
        },
        anchor: {
          x: 115,
          y: 33
        }
      },
      txt_level0: {
        rect: {
          x: 234,
          y: 1442,
          w: 232,
          h: 42
        },
        anchor: {
          x: 116,
          y: 21
        }
      },
      txt_level2: {
        rect: {
          x: 468,
          y: 1442,
          w: 232,
          h: 42
        },
        anchor: {
          x: 116,
          y: 21
        }
      },
      txt_level4: {
        rect: {
          x: 2,
          y: 1510,
          w: 232,
          h: 42
        },
        anchor: {
          x: 116,
          y: 21
        }
      },
      txt_level6: {
        rect: {
          x: 236,
          y: 1510,
          w: 232,
          h: 42
        },
        anchor: {
          x: 116,
          y: 21
        }
      },
      txt_back_title: {
        rect: {
          x: 470,
          y: 1510,
          w: 116,
          h: 42
        },
        anchor: {
          x: 58,
          y: 21
        }
      },
      txt_paused: {
        rect: {
          x: 588,
          y: 1510,
          w: 174,
          h: 66
        },
        anchor: {
          x: 87,
          y: 33
        }
      },
      txt_resume: {
        rect: {
          x: 2,
          y: 1578,
          w: 86,
          h: 42
        },
        anchor: {
          x: 43,
          y: 21
        }
      },
      txt_restart_level: {
        rect: {
          x: 90,
          y: 1578,
          w: 154,
          h: 42
        },
        anchor: {
          x: 77,
          y: 21
        }
      },
      txt_home: {
        rect: {
          x: 246,
          y: 1578,
          w: 116,
          h: 42
        },
        anchor: {
          x: 58,
          y: 21
        }
      },
      txt_clear: {
        rect: {
          x: 364,
          y: 1578,
          w: 132,
          h: 68
        },
        anchor: {
          x: 66,
          y: 34
        }
      },
      txt_process_score: {
        rect: {
          x: 498,
          y: 1578,
          w: 116,
          h: 42
        },
        anchor: {
          x: 58,
          y: 21
        }
      },
      txt_medal_bonus: {
        rect: {
          x: 616,
          y: 1578,
          w: 150,
          h: 42
        },
        anchor: {
          x: 75,
          y: 21
        }
      },
      txt_time_bonus: {
        rect: {
          x: 2,
          y: 1648,
          w: 150,
          h: 42
        },
        anchor: {
          x: 75,
          y: 21
        }
      },
      txt_total: {
        rect: {
          x: 154,
          y: 1648,
          w: 98,
          h: 52
        },
        anchor: {
          x: 49,
          y: 26
        }
      },
      txt_collection_done: {
        rect: {
          x: 254,
          y: 1648,
          w: 220,
          h: 38
        },
        anchor: {
          x: 110,
          y: 19
        }
      },
      txt_collection_open: {
        rect: {
          x: 476,
          y: 1648,
          w: 238,
          h: 38
        },
        anchor: {
          x: 119,
          y: 19
        }
      },
      txt_gameover: {
        rect: {
          x: 2,
          y: 1702,
          w: 226,
          h: 64
        },
        anchor: {
          x: 113,
          y: 32
        }
      },
      txt_retry: {
        rect: {
          x: 230,
          y: 1702,
          w: 86,
          h: 42
        },
        anchor: {
          x: 43,
          y: 21
        }
      },
      txt_back_select: {
        rect: {
          x: 318,
          y: 1702,
          w: 116,
          h: 42
        },
        anchor: {
          x: 58,
          y: 21
        }
      },
      txt_score: {
        rect: {
          x: 436,
          y: 1702,
          w: 66,
          h: 34
        },
        anchor: {
          x: 33,
          y: 17
        }
      },
      txt_extra_life: {
        rect: {
          x: 504,
          y: 1702,
          w: 152,
          h: 42
        },
        anchor: {
          x: 76,
          y: 21
        }
      },
      txt_loading: {
        rect: {
          x: 2,
          y: 1768,
          w: 148,
          h: 42
        },
        anchor: {
          x: 74,
          y: 21
        }
      },
      txt_load_error: {
        rect: {
          x: 152,
          y: 1768,
          w: 440,
          h: 42
        },
        anchor: {
          x: 220,
          y: 21
        }
      },
      ui_logo: {
        rect: {
          x: 2,
          y: 1812,
          w: 560,
          h: 160
        },
        anchor: {
          x: 280,
          y: 80
        }
      }
    }
  };

  // minigame/assets/atlas_parallax.json
  var atlas_parallax_default = {
    image: "atlas_parallax.png",
    size: [
      1536,
      2048
    ],
    frames: {
      bg_morning_clouds: {
        rect: {
          x: 0,
          y: 0,
          w: 768,
          h: 1024
        },
        anchor: {
          x: 0,
          y: 0
        }
      },
      bg_day_clouds: {
        rect: {
          x: 768,
          y: 0,
          w: 768,
          h: 1024
        },
        anchor: {
          x: 0,
          y: 0
        }
      },
      bg_dusk_clouds: {
        rect: {
          x: 0,
          y: 1024,
          w: 768,
          h: 1024
        },
        anchor: {
          x: 0,
          y: 0
        }
      },
      bg_night_clouds: {
        rect: {
          x: 768,
          y: 1024,
          w: 768,
          h: 1024
        },
        anchor: {
          x: 0,
          y: 0
        }
      }
    }
  };

  // minigame/src/render/artwork.ts
  var TONES = ["morning", "day", "dusk", "night"];
  var DESIGN_WIDTH = 768;
  var DESIGN_HEIGHT = 1024;
  var ATLASES = [atlas_main_default, atlas_enemies_default, atlas_parallax_default, atlas_ui_default];
  var BACKGROUNDS = [...TONES, "title"];
  function image(path) {
    return new Promise((resolve, reject) => {
      const sprite = platform.createImage();
      sprite.onload = () => resolve(sprite);
      sprite.onerror = () => reject(new Error(`\u7D20\u6750\u52A0\u8F7D\u5931\u8D25 ${path}`));
      sprite.src = `assets/${path}`;
    });
  }
  var Artwork = class {
    constructor() {
      this.frames = /* @__PURE__ */ new Map();
      this.backgrounds = /* @__PURE__ */ new Map();
    }
    async load() {
      const atlasJobs = ATLASES.map(async (atlas) => {
        const img = await image(atlas.image);
        for (const [name, frame2] of Object.entries(atlas.frames)) this.frames.set(name, { image: img, frame: frame2 });
      });
      const backgroundJobs = BACKGROUNDS.map(async (name) => {
        const file = name === "title" ? "ui_title_bg.jpg" : `bg_${name}_sky.jpg`;
        this.backgrounds.set(name, await image(file));
      });
      await Promise.all([...atlasJobs, ...backgroundJobs]);
    }
    background(ctx2, name, x, y, w, h) {
      ctx2.drawImage(this.backgrounds.get(name), x, y, w, h);
    }
    cover(ctx2, name, width, height) {
      const scale = Math.max(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
      const w = DESIGN_WIDTH * scale;
      const h = DESIGN_HEIGHT * scale;
      this.background(ctx2, name, (width - w) / 2, (height - h) / 2, w, h);
    }
    hasSprite(key) {
      return this.frames.has(key);
    }
    sprite(ctx2, key, x, y, width, height) {
      const { frame: frame2, image: img } = this.frames.get(key);
      const { rect, anchor } = frame2;
      const w = width != null ? width : rect.w;
      const h = height != null ? height : rect.h * w / rect.w;
      ctx2.drawImage(
        img,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        x - anchor.x * w / rect.w,
        y - anchor.y * h / rect.h,
        w,
        h
      );
    }
    panel(ctx2, x, y, w, h, key = "ui_panel") {
      const { frame: frame2, image: img } = this.frames.get(key);
      const { rect, slice } = frame2;
      const { left, right, top, bottom } = slice;
      const sx = [0, left, rect.w - right, rect.w];
      const sy = [0, top, rect.h - bottom, rect.h];
      const dx = [0, left, w - right, w];
      const dy = [0, top, h - bottom, h];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx2.drawImage(
            img,
            rect.x + sx[c],
            rect.y + sy[r],
            sx[c + 1] - sx[c],
            sy[r + 1] - sy[r],
            x + dx[c],
            y + dy[r],
            dx[c + 1] - dx[c],
            dy[r + 1] - dy[r]
          );
        }
      }
    }
  };

  // minigame/src/render/renderer.ts
  var SX = DESIGN_WIDTH / VIEW;
  var SY = DESIGN_HEIGHT / VIEW;
  var INK = "#171c44";
  var MAP_HEIGHT = { morning: 2880, day: 2880, dusk: 2976, night: 2976 };
  var tween = (from, to, alpha) => from + (to - from) * alpha;
  var wrap = (n, period) => (n % period + period) % period;
  function objectSprite(obj) {
    if (isEnemy(obj.type)) return `enemy${obj.type}_${obj.hit ? "hit" : Math.floor(obj.age / 2) % 2}`;
    switch (obj.type) {
      case OBJECT.platform:
        return obj.param === MARKER.goal ? "plat_goal" : obj.param > 0 ? "plat_move" : "plat_normal";
      case OBJECT.vanish:
        return obj.vanish ? `plat_vanish_${VANISH_TICKS - obj.vanish}` : "plat_vanish";
      case OBJECT.spike:
        return "plat_spike";
      case OBJECT.spring:
        return `plat_spring_${obj.pressed > 0 ? SPRING_PRESSED_TICKS - obj.pressed : 0}`;
      case OBJECT.boost:
        return "ring_boost";
      case OBJECT.ring:
        return obj.breaks ? `ring_score_break_${RING_BREAK_TICKS - obj.breaks}` : "ring_score";
      case OBJECT.medal:
        return `medal_${Math.floor(obj.age / 2) % 3}`;
      case OBJECT.orb:
        return "orb_inv";
      case OBJECT.finishFlag:
        return "flag_goal";
      default:
        throw new Error(`Missing object sprite for type ${obj.type}`);
    }
  }
  function playerSprite(p, tick) {
    if (p.landed) return "player_land";
    switch (p.state) {
      case "dead":
        return "player_dead";
      case "hurt":
        return "player_hurt";
      case "fall":
        return `player_fall_${Math.floor(p.age / 2) % 2}`;
      case "standing":
        return "player_fall_0";
      case "autoRise":
        return `player_rise_${tick % 3}`;
      case "double":
        return p.age < 3 ? `player_dbl_${p.age}` : `player_rise_${p.age % 2}`;
      default:
        return `player_rise_${p.age % 2}`;
    }
  }
  function drawObject(ctx2, art2, obj, camera, alpha, ordinaryTakeoff, tick) {
    if (obj.consumed || obj.vanish && VANISH_TICKS - obj.vanish >= VANISH_VISIBLE_TICKS) return;
    if (obj.type === OBJECT.checkpointFlag) {
      const raising = obj.flagRaisedAt === null ? null : tick - obj.flagRaisedAt;
      const frame3 = raising === null ? `obj_flag_low_${tick % 3}` : raising < 4 ? `obj_flag_raise_${raising}` : `obj_flag_high_${(raising - 4) % 3}`;
      art2.sprite(ctx2, frame3, obj.x * SX, (obj.y - camera) * SY);
      return;
    }
    const { width, height } = objectBox(obj.type);
    const x = (tween(obj.px, obj.x, alpha) + width / 2) * SX;
    const y = (tween(obj.py, obj.y, alpha) - camera) * SY;
    if (y < -160 || y > DESIGN_HEIGHT + 160) return;
    const frame2 = objectSprite(obj);
    if (isPlatform(obj.type) || obj.type === OBJECT.finishFlag) {
      art2.sprite(ctx2, frame2, x, y + (ordinaryTakeoff && obj.sink > 0 ? PLATFORM_OFFSET * SY : 0));
      return;
    }
    const cy = y + height * SY / 2;
    if (!isEnemy(obj.type)) {
      art2.sprite(ctx2, frame2, x, cy);
      return;
    }
    ctx2.save();
    ctx2.translate(x, cy);
    if (obj.hit) ctx2.rotate(obj.hit.age % 2 * ENEMY_HIT_TURN);
    ctx2.scale(obj.direction, 1);
    art2.sprite(ctx2, frame2, 0, 0);
    ctx2.restore();
    if (obj.hit && obj.hit.age < 2) art2.sprite(ctx2, "fx_spark", x, cy);
  }
  function effects(ctx2, art2, world2, alpha) {
    const sx = DESIGN_WIDTH / ORIGINAL_WIDTH;
    const sy = DESIGN_HEIGHT / ORIGINAL_HEIGHT;
    for (const coin of world2.coins) {
      art2.sprite(ctx2, "fx_coin", tween(coin.px, coin.x, alpha) * sx, tween(coin.py, coin.y, alpha) * sy, 35);
    }
    const label = world2.combo;
    if (label && label.age < COMBO_LABEL.visible) {
      const x = Math.max(54, Math.min(DESIGN_WIDTH - 54, label.x * sx));
      const y = tween(label.py, label.y, alpha) * sy;
      art2.sprite(ctx2, "fx_score_bg", x, y);
      text(ctx2, `+${label.points}`, x, y, 23);
    }
  }
  function text(ctx2, label, x, y, size, color = INK) {
    ctx2.fillStyle = color;
    ctx2.font = `bold ${size}px sans-serif`;
    ctx2.textAlign = "center";
    ctx2.textBaseline = "middle";
    ctx2.fillText(label, x, y);
  }
  function hud(ctx2, art2, world2, camera, tone) {
    ctx2.fillStyle = "rgba(255,255,255,0.78)";
    ctx2.fillRect(0, 0, DESIGN_WIDTH, 76);
    const metrics = [
      { icon: "ui_icon_medal", value: String(world2.medals), x: 150, color: INK },
      { icon: "ui_icon_life", value: String(world2.lives), x: 280, color: INK },
      {
        icon: "ui_icon_time",
        value: `${Math.floor(world2.seconds / 60)}:${String(world2.seconds % 60).padStart(2, "0")}`,
        x: 650,
        color: world2.seconds < WARNING_SECONDS ? "#a22949" : INK
      }
    ];
    for (const { icon, value, x, color } of metrics) {
      art2.sprite(ctx2, icon, x - 38, 45, 44);
      text(ctx2, value, x + 30, 45, 31, color);
    }
    art2.sprite(ctx2, "txt_score", 399, 45);
    text(ctx2, String(world2.score), 506, 45, 29);
    const mapHeight = MAP_HEIGHT[tone];
    const cameraPx = Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
    const mapCamera = Math.max(0, cameraPx - mapHeight + Math.trunc((2 * mapHeight - ORIGINAL_HEIGHT - cameraPx) / 2));
    const progress = 1 - Math.min(1, mapCamera / (mapHeight - ORIGINAL_HEIGHT));
    const railX = DESIGN_WIDTH - 24;
    const railY = DESIGN_HEIGHT / 4;
    const railHeight = DESIGN_HEIGHT / 2;
    const fillY = railY + 5;
    const fillHeight = railHeight - 10;
    art2.sprite(ctx2, "ui_progress_track", railX, railY);
    ctx2.save();
    ctx2.beginPath();
    ctx2.rect(railX - 10, fillY + fillHeight * (1 - progress), 20, fillHeight * progress);
    ctx2.clip();
    art2.sprite(ctx2, "ui_progress_fill", railX, fillY);
    ctx2.restore();
    art2.sprite(ctx2, "ui_progress_marker", railX - 23, railY + railHeight * (1 - progress));
    const remaining = world2.player.invincible;
    if (remaining > 0) {
      const center = DESIGN_WIDTH / 2;
      const fillWidth = 374;
      ctx2.save();
      if (remaining < INVINCIBLE_FLASH_BELOW && remaining % HUD_FLASH_PERIOD >= HUD_FLASH_PERIOD / 2) {
        ctx2.globalAlpha = 0.32;
      }
      art2.sprite(ctx2, "ui_inv_track", center, 3);
      ctx2.beginPath();
      ctx2.rect(center - fillWidth / 2, 7, fillWidth * remaining / INVINCIBLE_TICKS, 12);
      ctx2.clip();
      art2.sprite(ctx2, "ui_inv_fill", center, 7);
      ctx2.restore();
    }
    if (world2.extraLifeFlash > 0 && world2.extraLifeFlash % HUD_FLASH_PERIOD < HUD_FLASH_PERIOD / 2) {
      art2.sprite(ctx2, "txt_extra_life", DESIGN_WIDTH / 2, DESIGN_HEIGHT / 10);
    }
  }
  function drawSky(ctx2, art2, world2, tone, alpha, width, height, originY) {
    const scale = width / DESIGN_WIDTH;
    const tile = DESIGN_HEIGHT * scale;
    const camera = tween(world2.previousCamera, world2.camera, alpha) * SY * scale;
    const sky = -wrap(camera * 0.18 - originY, tile);
    const clouds = -wrap(camera * 0.43 - originY, tile);
    for (let y = sky; y < height; y += tile) art2.background(ctx2, tone, 0, y, width, tile);
    for (let y = clouds; y < height; y += tile) art2.sprite(ctx2, `bg_${tone}_clouds`, 0, y, width, tile);
  }
  function drawWorld(ctx2, art2, world2, tone, alpha) {
    const camera = tween(world2.previousCamera, world2.camera, alpha);
    const p = world2.player;
    for (const obj of world2.objects) drawObject(ctx2, art2, obj, camera, alpha, p.state === "rise", world2.tick);
    const x = tween(p.px, p.x, alpha) * SX;
    const landingOffset = p.state === "rise" ? LAND_BASE : PLATFORM_OFFSET + LAND_BASE;
    const previousY = p.previouslyLanded ? p.py - landingOffset : p.py;
    const currentY = p.landed ? p.y - landingOffset : p.y;
    const y = (tween(previousY, currentY, alpha) - camera) * SY;
    if (p.landed) art2.sprite(ctx2, "fx_dust", x, y);
    if (p.state === "double" && p.age < 3) art2.sprite(ctx2, `fx_star_${p.age}`, x + 26, y + 12);
    if (p.blink % 2 === 0) {
      ctx2.save();
      ctx2.translate(x, y);
      ctx2.scale(p.facing, 1);
      art2.sprite(ctx2, playerSprite(p, world2.tick), 0, 0);
      if (p.invincible > 0 && p.state !== "dead") art2.sprite(ctx2, "player_inv", 0, 0);
      ctx2.restore();
    }
    effects(ctx2, art2, world2, alpha);
    hud(ctx2, art2, world2, camera, tone);
  }
  function drawJoystick(ctx2, art2, joystick, x, y, width, player) {
    ctx2.save();
    ctx2.beginPath();
    ctx2.rect(x, y, width, JOYSTICK.area);
    ctx2.clip();
    const bx = joystick.id === null ? x + width / 2 : joystick.x;
    const by = joystick.id === null ? y + JOYSTICK.area / 2 : joystick.y;
    art2.sprite(ctx2, "ui_joy_base", bx, by, JOYSTICK.radius * 2);
    for (const [index, [direction, asset]] of [["L", "left"], ["M", "center"], ["R", "right"]].entries()) {
      ctx2.globalAlpha = direction === joystick.direction || canDoubleJump(player) ? 1 : 0.62;
      art2.sprite(ctx2, `ui_joy_dir_${asset}`, bx + (index - 1) * 30, by - (index === 1 ? 38 : 23), 22);
    }
    ctx2.globalAlpha = 1;
    art2.sprite(
      ctx2,
      "ui_joy_knob",
      bx + joystick.dx * JOYSTICK.radius,
      by + joystick.dy * JOYSTICK.radius,
      JOYSTICK.knob * 2
    );
    ctx2.restore();
  }

  // minigame/src/scenes/menu.ts
  var LEVELS = ["0", "2", "4", "6"];
  var MUSIC_BUBBLE = { x: 702, y: 66, size: 84 };
  var PAUSE_BUBBLE = { x: 48, y: 45, size: 64 };
  var CENTER = DESIGN_WIDTH / 2;
  var BUTTON_HEIGHT = 92;
  var START = { action: "start", label: "start", x: CENTER, y: 640, w: 334 };
  var SELECT = [
    { action: "0", label: "level0", x: 225, y: 442, w: 272 },
    { action: "2", label: "level2", x: 543, y: 442, w: 272 },
    { action: "4", label: "level4", x: 225, y: 574, w: 272 },
    { action: "6", label: "level6", x: 543, y: 574, w: 272 },
    { action: "title", label: "back_title", x: CENTER, y: 714, w: 235, secondary: true }
  ];
  var OUTCOME = [
    { action: "retry", label: "retry", x: 230, y: 554, w: 254 },
    { action: "select", label: "back_select", x: 538, y: 554, w: 254, secondary: true }
  ];
  var PAUSE = [
    { action: "resume", label: "resume", x: CENTER, y: 452, w: 312 },
    { action: "retry", label: "restart_level", x: CENTER, y: 574, w: 312, secondary: true },
    { action: "title", label: "home", x: CENTER, y: 696, w: 312, secondary: true }
  ];
  var MENU_BUTTONS = {
    title: [START],
    select: SELECT,
    paused: PAUSE,
    clear: OUTCOME.map((button) => ({ ...button, y: 780 })),
    gameover: OUTCOME
  };
  function inBubble(x, y, bubble) {
    return Math.hypot(x - bubble.x, y - bubble.y) <= bubble.size / 2;
  }
  function actionAt(scene2, x, y, music, pause) {
    var _a2, _b2;
    if (scene2 === "title" && inBubble(x, y, music)) return "music";
    if (scene2 === "playing" && inBubble(x, y, pause)) return "pause";
    return (_b2 = (_a2 = MENU_BUTTONS[scene2]) == null ? void 0 : _a2.find((b) => Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= BUTTON_HEIGHT / 2)) == null ? void 0 : _b2.action;
  }
  function drawBubble(ctx2, art2, bubble, icon) {
    art2.sprite(ctx2, "ui_bubble", bubble.x, bubble.y, bubble.size);
    art2.sprite(ctx2, icon, bubble.x, bubble.y, bubble.size * 0.58);
  }
  function drawTitle(ctx2, art2, time) {
    art2.sprite(ctx2, "ui_logo", CENTER, 215 + Math.sin(time / 470) * 5, 605);
    art2.sprite(ctx2, "plat_normal", CENTER, 482, 230);
    const jump = time % 1600 / 1600;
    const bounce = Math.sin(jump * Math.PI) * 86;
    const pose = jump < 0.5 ? "rise" : "fall";
    art2.sprite(ctx2, `player_${pose}_${Math.floor(time / 150) % 2}`, CENTER, 504 - bounce, 145);
    for (const [i, [x, y]] of [[233, 360], [533, 328], [488, 441]].entries()) {
      art2.sprite(ctx2, `medal_${Math.floor(time / 250 + i) % 3}`, x, y, 38);
    }
    ctx2.save();
    ctx2.globalAlpha = 0.62 + 0.38 * Math.sin(time / 230) ** 2;
    art2.sprite(ctx2, "fx_star_0", 272, 300, 32);
    ctx2.globalAlpha = 0.62 + 0.38 * Math.cos(time / 230) ** 2;
    art2.sprite(ctx2, "fx_star_0", 443, 281, 25);
    ctx2.restore();
    art2.sprite(ctx2, "ui_rules_card", CENTER, 875);
    ctx2.fillStyle = "#171c44";
    ctx2.fillRect(271, 800, 2, 151);
    ctx2.fillRect(495, 800, 2, 151);
    drawRuleStick(ctx2, art2, 160, false);
    drawRuleStick(ctx2, art2, 384, true);
    art2.sprite(ctx2, "medal_0", 589, 842, 44);
    art2.sprite(ctx2, "medal_1", 630, 838, 38);
    for (const [i, [first, second]] of [["move", "move_detail"], ["up", "up_detail"], ["collect", "collect_detail"]].entries()) {
      const x = 160 + 224 * i;
      art2.sprite(ctx2, `txt_${first}`, x, 913);
      art2.sprite(ctx2, `txt_${second}`, x, 947);
    }
  }
  function drawRuleStick(ctx2, art2, x, up) {
    art2.sprite(ctx2, "ui_joy_base", x, 839, 92);
    art2.sprite(ctx2, "ui_joy_knob", x + (up ? 0 : 15), up ? 822 : 839, 48);
    if (up) {
      art2.sprite(ctx2, "ui_joy_dir_center", x, 781, 30);
      return;
    }
    for (const direction of [-1, 1]) {
      ctx2.save();
      ctx2.translate(x + direction * 68, 839);
      ctx2.rotate(direction * Math.PI / 4);
      art2.sprite(ctx2, direction < 0 ? "ui_joy_dir_left" : "ui_joy_dir_right", 0, 0, 35);
      ctx2.restore();
    }
  }
  function drawMenu(ctx2, art2, scene2, titleTime2, settlement) {
    var _a2;
    if (scene2 === "title") {
      drawTitle(ctx2, art2, titleTime2);
    } else if (scene2 === "select") {
      art2.sprite(ctx2, "txt_choose", CENTER, 300);
    } else if (scene2 === "paused") {
      art2.panel(ctx2, 68, 242, 632, 538, "ui_pause_panel");
      art2.sprite(ctx2, "txt_paused", CENTER, 345);
    } else if (scene2 === "clear" && settlement) {
      art2.panel(ctx2, 61, 207, 646, 668);
      art2.sprite(ctx2, "txt_clear", CENTER, 297);
      art2.sprite(ctx2, "txt_process_score", 221, 396);
      text(ctx2, String(settlement.processScore), 522, 396, 33);
      art2.sprite(ctx2, "txt_medal_bonus", 221, 462);
      text(ctx2, `${settlement.shownMedals} \xD7 ${MEDAL_POINTS}`, 522, 462, 33);
      art2.sprite(ctx2, "txt_time_bonus", 221, 528);
      text(ctx2, String(settlement.shownTimeBonus), 522, 528, 33);
      if (!isScoreRolling(settlement)) {
        art2.sprite(ctx2, "txt_total", 221, 609);
        text(ctx2, String(settlement.total), 522, 609, 43);
      }
      art2.sprite(ctx2, settlement.collectionComplete ? "txt_collection_done" : "txt_collection_open", CENTER, 688);
    } else if (scene2 === "gameover") {
      art2.panel(ctx2, 68, 332, 632, 330);
      art2.sprite(ctx2, "txt_gameover", CENTER, 438);
    }
    for (const b of (_a2 = MENU_BUTTONS[scene2]) != null ? _a2 : []) {
      const frame2 = b.action === "start" ? "ui_title_start" : b.secondary ? "ui_btn_secondary" : "ui_btn_primary";
      art2.sprite(ctx2, frame2, b.x, b.y, b.w, b.action === "start" ? 88 : BUTTON_HEIGHT);
      art2.sprite(ctx2, `txt_${b.label}`, b.x, b.y);
    }
  }
  function drawLoading(ctx2, art2, scene2) {
    const frame2 = scene2 === "loading" ? "txt_loading" : "txt_load_error";
    if (art2.hasSprite(frame2)) art2.sprite(ctx2, frame2, CENTER, DESIGN_HEIGHT / 2);
    else if (scene2 === "error") text(ctx2, "\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u5C0F\u6E38\u620F", CENTER, DESIGN_HEIGHT / 2, 31);
  }

  // minigame/src/index.ts
  var canvas = platform.createCanvas();
  var ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("\u65E0\u6CD5\u521B\u5EFA\u5C0F\u6E38\u620F\u753B\u5E03");
  var context = ctx;
  var art = new Artwork();
  var controls = new Controller();
  var audio = createAudio();
  var devKeyboard = useDevKeyboard();
  var scene = "loading";
  var level = "0";
  var world = null;
  var visible = true;
  var titleTime = 0;
  var accumulator = 0;
  var previousTime;
  var screen;
  function fitCanvas() {
    var _a2, _b2, _c, _d, _e, _f, _g, _h, _i;
    const { windowWidth, windowHeight, pixelRatio, safeArea } = (_c = (_b2 = (_a2 = platform).getWindowInfo) == null ? void 0 : _b2.call(_a2)) != null ? _c : platform.getSystemInfoSync();
    const ratio = pixelRatio > 0 ? pixelRatio : 1;
    canvas.width = Math.round(windowWidth * ratio);
    canvas.height = Math.round(windowHeight * ratio);
    const top = Math.max(0, (_d = safeArea == null ? void 0 : safeArea.top) != null ? _d : 0);
    const bottom = Math.min(windowHeight, (_e = safeArea == null ? void 0 : safeArea.bottom) != null ? _e : windowHeight);
    const side = Math.max(0, (_f = safeArea == null ? void 0 : safeArea.left) != null ? _f : 0);
    const right = Math.min(windowWidth, (_g = safeArea == null ? void 0 : safeArea.right) != null ? _g : windowWidth);
    const availableHeight = bottom - top;
    const scale = Math.max(1 / DESIGN_WIDTH, Math.min(
      (right - side) / DESIGN_WIDTH,
      (availableHeight - JOYSTICK.area) / DESIGN_HEIGHT
    ));
    const width = DESIGN_WIDTH * scale;
    const height = DESIGN_HEIGHT * scale;
    const x = side + (right - side - width) / 2;
    const y = top + Math.max(0, (availableHeight - height - JOYSTICK.area) / 2);
    const capsule = (_i = (_h = platform).getMenuButtonBoundingClientRect) == null ? void 0 : _i.call(_h);
    function clearCapsule(bubble) {
      if (!capsule || capsule.right <= capsule.left || capsule.bottom <= capsule.top) return bubble;
      const radius = bubble.size * scale / 2;
      const cx = x + bubble.x * scale;
      const cy = y + bubble.y * scale;
      const gap = 4;
      if (cx + radius + gap <= capsule.left || cx - radius - gap >= capsule.right || cy + radius + gap <= capsule.top || cy - radius - gap >= capsule.bottom) return bubble;
      return { ...bubble, y: (capsule.bottom + gap + radius - y) / scale };
    }
    return {
      ratio,
      windowWidth,
      windowHeight,
      x,
      y,
      width,
      height,
      scale,
      music: clearCapsule(MUSIC_BUBBLE),
      pause: clearCapsule(PAUSE_BUBBLE)
    };
  }
  screen = fitCanvas();
  var _a, _b;
  (_b = (_a = platform).onWindowResize) == null ? void 0 : _b.call(_a, () => {
    screen = fitCanvas();
    controls.reset();
  });
  function startLevel(key) {
    level = key;
    world = createWorld(key === "0" ? rows : levels_default[key]);
    scene = "playing";
    accumulator = 0;
    controls.reset();
    audio.play("jump");
  }
  function activeScene() {
    return scene === "playing" && (world == null ? void 0 : world.paused) ? "paused" : scene;
  }
  function pauseGame() {
    if (scene !== "playing" || !world) return;
    world.paused = true;
    controls.reset();
    audio.stopEffects();
  }
  function choose(action) {
    if (action === "music") {
      audio.toggleMusic();
      audio.play("ui_tap");
      return;
    }
    if (action === "pause") {
      pauseGame();
      return;
    }
    if (action === "resume") {
      if (!world) return;
      world.paused = false;
      previousTime = void 0;
      audio.play("ui_tap");
      return;
    }
    audio.startMusic();
    audio.play(action === "title" || action === "select" ? "ui_back" : "ui_tap");
    if (action === "start" || action === "select") {
      scene = "select";
      world = null;
    } else if (action === "title") {
      scene = "title";
      titleTime = 0;
      world = null;
    } else {
      startLevel(action === "retry" ? level : action);
    }
  }
  platform.onTouchStart(({ changedTouches }) => {
    const active = activeScene();
    for (const touch of changedTouches) {
      const x = touch.clientX - screen.x;
      const y = touch.clientY - screen.y;
      const action = actionAt(active, x / screen.scale, y / screen.scale, screen.music, screen.pause);
      if (action) {
        choose(action);
        return;
      }
      if (active === "clear" && (world == null ? void 0 : world.settlement)) {
        const sound = fastForwardSettlement(world.settlement);
        if (sound) audio.play(sound);
        return;
      }
      if (active === "playing" && x >= 0 && x <= screen.width && y >= screen.height && y < screen.height + JOYSTICK.area) {
        controls.joystick.start(touch.identifier, touch.clientX, touch.clientY);
      }
    }
  });
  platform.onTouchMove(({ changedTouches }) => {
    if (activeScene() !== "playing") return;
    for (const point of changedTouches) controls.move(point.identifier, point.clientX, point.clientY);
  });
  var releaseTouch = ({ changedTouches }) => {
    for (const point of changedTouches) controls.joystick.end(point.identifier);
  };
  platform.onTouchEnd(releaseTouch);
  platform.onTouchCancel(releaseTouch);
  if (devKeyboard) {
    console.info("\u5F00\u53D1\u7248\u952E\u76D8\uFF1AA/D \u5DE6\u53F3\u79FB\u52A8\uFF0CQ/W/E \u6216\u7A7A\u683C\u4E8C\u6BB5\u8DF3");
    if (platform.onKeyDown && platform.onKeyUp) {
      platform.onKeyDown((event) => {
        if (activeScene() === "playing") controls.keyDown(event);
      });
      platform.onKeyUp((event) => controls.keyUp(event));
    } else if (typeof window !== "undefined") {
      window.addEventListener("keydown", (event) => {
        if (activeScene() === "playing") controls.keyDown(event);
      });
      window.addEventListener("keyup", (event) => controls.keyUp(event));
    }
  }
  platform.onHide(() => {
    visible = false;
    previousTime = void 0;
    if (scene === "playing") pauseGame();
    else audio.stopEffects();
  });
  platform.onShow(() => {
    visible = true;
    previousTime = void 0;
    audio.startMusic();
  });
  function render(alpha) {
    var _a2;
    const { ratio, windowWidth, windowHeight, x, y, width, height, scale, music, pause } = screen;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const active = activeScene();
    const tone = TONES[LEVELS.indexOf(level)];
    const stage = scene === "playing" || scene === "gameover" ? world : null;
    if (active === "loading" || active === "error") {
      context.fillStyle = "#e1f3fc";
      context.fillRect(0, 0, windowWidth, windowHeight);
    } else if (stage) {
      const stageAlpha = scene === "playing" ? alpha : 1;
      drawSky(context, art, stage, tone, stageAlpha, windowWidth, windowHeight, y);
      context.save();
      context.beginPath();
      context.rect(x, y, width, height);
      context.clip();
      context.translate(x, y);
      context.scale(scale, scale);
      drawWorld(context, art, stage, tone, stageAlpha);
      if (scene === "playing") drawBubble(context, art, pause, "ui_icon_pause");
      context.restore();
      if (scene === "playing") drawJoystick(context, art, controls.joystick, x, y + height, width, stage.player);
    } else {
      art.cover(context, active === "clear" ? tone : "title", windowWidth, windowHeight);
    }
    if (active === "paused" || active === "clear" || active === "gameover") {
      context.fillStyle = "rgba(23,28,68,0.28)";
      context.fillRect(0, 0, windowWidth, windowHeight);
    }
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    if (active === "loading" || active === "error") drawLoading(context, art, active);
    else drawMenu(context, art, active, titleTime, (_a2 = world == null ? void 0 : world.settlement) != null ? _a2 : null);
    if (active === "title") {
      drawBubble(context, art, music, audio.musicEnabled ? "ui_icon_music_on" : "ui_icon_music_off");
    }
    context.restore();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;
    const elapsed = previousTime === void 0 ? 0 : Math.max(0, now - previousTime);
    previousTime = now;
    if (scene === "title") titleTime += elapsed;
    if ((scene === "playing" || scene === "clear") && world && !world.paused) {
      accumulator += Math.min(elapsed, TICK_MS * MAX_FRAME_STEPS);
      for (let step = 0; accumulator >= TICK_MS && step < MAX_FRAME_STEPS; step++) {
        accumulator -= TICK_MS;
        stepWorld(world, controls.take());
        for (const sound of world.sounds) audio.play(sound);
        if (scene === "playing" && (world.result === "clear" || world.result === "gameover")) {
          scene = world.result;
          controls.reset();
          accumulator = 0;
          break;
        }
      }
    }
    render(accumulator / TICK_MS);
  }
  requestAnimationFrame(frame);
  void art.load().then(() => {
    scene = "title";
    if (visible) audio.startMusic();
  }).catch((error) => {
    scene = "error";
    console.error(error);
  });
})();
