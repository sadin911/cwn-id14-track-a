# DATA-CARD · hw-14a-2ok9u6

| เรื่อง | ค่า |
|---|---|
| Dataset | construction-site-safety รุ่น 28 (Roboflow Universe · CC BY 4.0) · รูปแบบ YOLO |
| Training Set | 2605 ภาพ · 36895 กรอบ (ใช้ทั้งหมด) |
| Validation Set | 114 ภาพ · 697 กรอบ (ใช้เลือก checkpoint และ conf_threshold) |
| Test Set | ไม่ใช้ (ห้ามตามโจทย์) |
| ภาพบวกจริง (มี NO-Hardhat ≥ 1) | train 1380 · val 37 |
| คลาส | 10 คลาสตาม data.yaml · โจทย์ใช้ Person · NO-Hardhat · NO-Mask · NO-Safety Vest |

## จำนวนกรอบต่อคลาส

| คลาส | train | val |
|---|---|---|
| Hardhat | 3145 | 79 |
| Mask | 1651 | 21 |
| NO-Hardhat | 2317 | 69 |
| NO-Mask | 3097 | 74 |
| NO-Safety Vest | 3962 | 106 |
| Person | 9532 | 166 |
| Safety Cone | 3366 | 44 |
| Safety Vest | 3033 | 41 |
| machinery | 5247 | 55 |
| vehicle | 1545 | 42 |

หมายเหตุ: ภาพใน Training Set เป็นภาพตัดต่อ (Mosaic) ส่วน Validation Set เป็นภาพเดี่ยว
