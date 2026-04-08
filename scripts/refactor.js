const fs = require('fs');
const path = require('path');

const renames = [
  ['src/store/householdStore.ts', 'src/store/spendingGroupStore.ts'],
  ['src/services/householdService.ts', 'src/services/spendingGroupService.ts'],
  ['src/screens/HouseholdScreen.tsx', 'src/screens/SpendingGroupScreen.tsx'],
  ['src/screens/household/HouseholdComponents.tsx', 'src/screens/household/SpendingGroupComponents.tsx']
];

renames.forEach(([oldPath, newPath]) => {
  const oldFull = path.join(__dirname, '..', oldPath);
  const newFull = path.join(__dirname, '..', newPath);
  if (fs.existsSync(oldFull)) {
    fs.renameSync(oldFull, newFull);
    console.log(`Renamed ${oldPath} to ${newPath}`);
  }
});

// Rename directory
const oldDir = path.join(__dirname, '..', 'src/screens/household');
const newDir = path.join(__dirname, '..', 'src/screens/spending-group');
if (fs.existsSync(oldDir)) {
  fs.renameSync(oldDir, newDir);
  console.log('Renamed household dir to spending-group');
}


const files = [
  'src/types/index.ts',
  'src/store/spendingGroupStore.ts',
  'src/services/spendingGroupService.ts',
  'src/screens/SpendingGroupScreen.tsx',
  'src/screens/spending-group/SpendingGroupComponents.tsx',
  'src/navigation/TabNavigator.tsx',
  'src/screens/UtilityHubScreen.tsx',
  'firestore.rules'
];

files.forEach(file => {
  const fullPath = path.join(__dirname, '..', file);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    
    // Replace names
    content = content.replace(/HouseholdComponents/g, 'SpendingGroupComponents');
    content = content.replace(/HouseholdScreen/g, 'SpendingGroupScreen');
    content = content.replace(/HouseholdMembers/g, 'SpendingGroupMembers');
    content = content.replace(/HouseholdOverview/g, 'SpendingGroupOverview');
    content = content.replace(/HouseholdWallets/g, 'SpendingGroupWallets');
    content = content.replace(/HouseholdStatsView/g, 'SpendingGroupStatsView');
    
    content = content.replace(/HouseholdTransaction/g, 'SpendingGroupTransaction');
    content = content.replace(/HouseholdMember/g, 'SpendingGroupMember');
    content = content.replace(/HouseholdRole/g, 'SpendingGroupRole');
    content = content.replace(/HouseholdAlert/g, 'SpendingGroupAlert');
    content = content.replace(/HouseholdStats/g, 'SpendingGroupStats');
    content = content.replace(/HouseholdGoal/g, 'SpendingGroupGoal');
    content = content.replace(/HouseholdInvite/g, 'SpendingGroupInvite');
    content = content.replace(/Household/g, 'SpendingGroup');

    content = content.replace(/useHouseholdStore/g, 'useSpendingGroupStore');
    content = content.replace(/householdStore/g, 'spendingGroupStore');
    content = content.replace(/householdService/g, 'spendingGroupService');
    
    content = content.replace(/householdId/g, 'spendingGroupId');
    content = content.replace(/households/g, 'spendingGroups');
    content = content.replace(/activeHouseholdId/g, 'activeSpendingGroupId');
    content = content.replace(/switchHousehold/g, 'switchSpendingGroup');
    content = content.replace(/createHousehold/g, 'createSpendingGroup');
    content = content.replace(/getActiveHousehold/g, 'getActiveSpendingGroup');
    content = content.replace(/getHouseholdWallets/g, 'getSpendingGroupWallets');
    
    content = content.replace(/HH_COL/g, 'SG_COL');
    content = content.replace(/household/g, 'spendingGroup');
    
    content = content.replace(/'households'/g, "'spending_groups'");
    content = content.replace(/'household_transactions'/g, "'spending_group_transactions'");
    content = content.replace(/'household_goals'/g, "'spending_group_goals'");
    
    content = content.replace(/Nhóm & Gia đình/g, 'Nhóm chi tiêu');
    content = content.replace(/Gia đình \/ Nhóm/g, 'Nhóm chi tiêu');
    content = content.replace(/"Gia đình"/g, '"Nhóm chi tiêu"');
    content = content.replace(/>Gia đình</g, '>Nhóm chi tiêu<');
    content = content.replace(/gia đình hoặc bạn bè/g, 'bạn bè hoặc người thân');
    content = content.replace(/household/g, 'spending-group'); // for relative paths like './household/HouseholdComponents' -> './spending-group/SpendingGroupComponents'
    
    fs.writeFileSync(fullPath, content);
    console.log(`Updated ${file}`);
  } else {
    console.error(`File not found: ${fullPath}`);
  }
});
