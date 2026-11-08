const fs = require('fs');
let s = fs.readFileSync('lib/screens/dashboard_screen.dart', 'utf8');

s = s.replace(
  'class DashboardScreen extends StatefulWidget {\n  const DashboardScreen({super.key});',
  'class DashboardScreen extends StatefulWidget {\n  final int initialTabIndex;\n  const DashboardScreen({super.key, this.initialTabIndex = 0});'
);

s = s.replace(
  '  @override\n  void initState() {\n    super.initState();\n    _loadUser();',
  '  @override\n  void initState() {\n    super.initState();\n    _currentIndex = widget.initialTabIndex;\n    _loadUser();'
);

fs.writeFileSync('lib/screens/dashboard_screen.dart', s, 'utf8');
console.log('Updated dashboard_screen.dart with initialTabIndex support');
