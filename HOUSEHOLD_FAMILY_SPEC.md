# Household / Family Specification

## Mục tiêu
Xây dựng module Household/Family để quản lý chi tiêu nhóm minh bạch theo role, shared wallet, quota và thống kê theo thành viên.

## Phạm vi MVP đã triển khai
1. Tạo Household với role admin mặc định cho người tạo.
2. Mời thành viên bằng email/link (mô phỏng bằng invite list).
3. Accept/Reject invite trong app.
4. Shared Wallet cho nhóm (cash/bank/e-wallet/saving).
5. Thêm transaction vào quỹ chung, lưu người thực hiện + category.
6. Quota theo thành viên và cảnh báo vượt quota.
7. Lịch sử giao dịch nhóm với filter theo ngày/member/category.
8. Thống kê nhóm:
   - Tổng thu
   - Tổng chi
   - Số dư nhóm
   - So sánh đóng góp theo member
   - Top category chi tiêu
9. Notifications/Alerts trong module nhóm:
   - Có giao dịch mới
   - Vượt quota
10. Offline/Sync mô phỏng:
   - Queue các transaction pending khi offline
   - Sync lại theo timestamp khi online
   - Conflict resolution đơn giản: ổn định theo timestamp

## Role và phân quyền
### Admin
- Tạo/chỉnh sửa household
- Thêm/xóa member
- Tạo shared wallet
- Thiết lập quota cho member

### Member
- Xem thông tin household
- Thêm transaction vào shared wallet
- Xem lịch sử và thống kê
- Không đổi cấu hình nhóm

## Data model MVP
- Household
- HouseholdMember
- HouseholdInvite
- SharedWallet
- HouseholdTransaction
- MemberQuota
- HouseholdAlert

## Luồng người dùng
1. User vào Tiện ích > Hộ gia đình.
2. Nếu chưa có nhóm: tạo household.
3. Admin tạo shared wallet và gửi invite.
4. Member accept invite.
5. Thành viên thêm chi/thu vào shared wallet.
6. Dashboard cập nhật số dư, alerts, biểu đồ member/category.

## Giai đoạn tiếp theo
1. Persist dữ liệu Household lên Firestore.
2. Push notifications thật qua Expo notifications.
3. Quota theo tuần/tháng.
4. Goal progress của nhóm.
5. Đồng bộ conflict nâng cao (CRDT/merge policy).
