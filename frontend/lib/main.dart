import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:firebase_core/firebase_core.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/signup_screen.dart';
import 'screens/forgot_password_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/activities_screen.dart';
import 'screens/recommendations_screen.dart';
import 'screens/travel_journals_screen.dart';
import 'screens/favorites_screen.dart';
import 'screens/preferences_screen.dart';
import 'screens/itinerary_planner_screen.dart';
import 'modules/exploration/screens/search_places_screen.dart';
import 'screens/sos/sos_screen.dart';
import 'screens/sos/sos_alert_sent_screen.dart';
import 'screens/sos/incident_report_screen.dart';
import 'screens/sos/specific_emergency_screens.dart';
import 'screens/security/security_hub_screen.dart';
import 'screens/security/safe_zones_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp(
      options: const FirebaseOptions(
        apiKey: "AIzaSyAPbrxOurWHEn539nmHWrABrd_oPYDFQaE",
        authDomain: "safetrip-283f4.firebaseapp.com",
        projectId: "safetrip-283f4",
        storageBucket: "safetrip-283f4.firebasestorage.app",
        messagingSenderId: "672380286505",
        appId: "1:672380286505:web:dd1adefe141ed65e220e38",
        measurementId: "G-3FEL5TG8JW",
      ),
    );
    runApp(const SafeTripApp());
  } catch (e) {
    runApp(MaterialApp(
      home: Scaffold(
        body: Center(
          child: Text('Erreur critique Firebase: $e', style: const TextStyle(color: Colors.red, fontSize: 18)),
        ),
      ),
    ));
  }
}

class SafeTripApp extends StatelessWidget {
  const SafeTripApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SafeTrip Mobile',
      theme: ThemeData(
        fontFamily: GoogleFonts.inter().fontFamily,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF1a2a5e),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF8FAFC),
        useMaterial3: true,
        // Professional AppBar theme
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.transparent,
          elevation: 0,
          scrolledUnderElevation: 0.5,
          centerTitle: true,
          titleTextStyle: TextStyle(
            color: Color(0xFF0F172A),
            fontSize: 18,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.3,
          ),
          iconTheme: IconThemeData(color: Color(0xFF0F172A)),
        ),
        // Elevated button style
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            elevation: 0,
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
            textStyle: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.2,
            ),
          ),
        ),
        // Card theme
        cardTheme: CardThemeData(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: BorderSide(color: Colors.grey.shade100),
          ),
          color: Colors.white,
          surfaceTintColor: Colors.transparent,
        ),
        // Divider
        dividerTheme: DividerThemeData(
          color: Colors.grey.shade100,
          thickness: 1,
          space: 1,
        ),
        // Input decoration
        inputDecorationTheme: InputDecorationTheme(
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide(color: Colors.grey.shade200),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide(color: Colors.grey.shade200),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFF1E60F8), width: 2),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFEF4444), width: 1),
          ),
          focusedErrorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: const BorderSide(color: Color(0xFFEF4444), width: 2),
          ),
          filled: true,
          fillColor: Colors.white,
          labelStyle: TextStyle(color: Colors.grey.shade500, fontWeight: FontWeight.w400),
          hintStyle: TextStyle(color: Colors.grey.shade400, fontSize: 14),
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        ),
        // Snackbar
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          elevation: 4,
        ),
      ),
      home: const SplashScreen(),
      routes: {
        '/login': (context) => const LoginScreen(),
        '/signup': (context) => const SignupScreen(),
        '/forgot-password': (context) => const ForgotPasswordScreen(),
        '/dashboard': (context) => const DashboardScreen(),
        '/activities': (context) => const ActivitiesScreen(),
        '/recommendations': (context) => const RecommendationsScreen(),
        '/journals': (context) => const TravelJournalsScreen(),
        '/favorites': (context) => const FavoritesScreen(),
        '/preferences': (context) => const PreferencesScreen(),
        '/itinerary': (context) => const ItineraryPlannerScreen(),
        '/exploration': (context) => const SearchPlacesScreen(),
        '/sos': (context) => const SosScreen(),
        '/sos-alert-sent': (context) => const SosAlertSentScreen(),
        '/contact-alert': (context) => const ContactAlertScreen(),
        '/incident-report': (context) => const IncidentReportScreen(),
        '/security': (context) => const SecurityHubScreen(),
        '/safe-zones': (context) => const SafeZonesScreen(),
        '/police-screen': (context) => const PoliceInterfaceScreen(),
        '/samu-screen': (context) => const SamuInterfaceScreen(),
        '/pompiers-screen': (context) => const PompiersInterfaceScreen(),
        '/europe-screen': (context) => const EuropeInterfaceScreen(),
      },
      debugShowCheckedModeBanner: false,
    );
  }
}
