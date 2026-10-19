import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:firebase_core/firebase_core.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/signup_screen.dart';
import 'screens/forgot_password_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/sos/sos_screen.dart';
import 'screens/sos/incident_report_screen.dart';
import 'screens/security/safe_zones_screen.dart';

import 'screens/security/location_sharing_screen.dart';
import 'screens/security/map_tracking_screen.dart';
import 'screens/sos/specific_emergency_screens.dart';
import 'screens/sos/sos_alert_sent_screen.dart';
import 'screens/activities_screen.dart';
import 'screens/recommendations_screen.dart';
import 'screens/travel_journals_screen.dart';
import 'screens/favorites_screen.dart';
import 'screens/preferences_screen.dart';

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
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1a2a5e)),
        scaffoldBackgroundColor: const Color(0xFFf0f2f8),
        useMaterial3: true,
        inputDecorationTheme: InputDecorationTheme(
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide(color: Colors.grey.shade300),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide(color: Colors.grey.shade300),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFF22d3ee), width: 2),
          ),
          filled: true,
          fillColor: Colors.white,
          labelStyle: const TextStyle(color: Colors.grey),
        ),
      ),
      home: const SplashScreen(),
      routes: {
        '/login': (context) => const LoginScreen(),
        '/signup': (context) => const SignupScreen(),
        '/forgot-password': (context) => const ForgotPasswordScreen(),
        '/dashboard': (context) => const DashboardScreen(),
        '/sos': (context) => const SosScreen(),
        '/incident-report': (context) => const IncidentReportScreen(),
        '/safe-zones': (context) => const SafeZonesScreen(),
      
        '/location-sharing': (context) => const LocationSharingScreen(),
        '/map-tracking': (context) => const MapTrackingScreen(),
        
        // Ajout des routes pour les 4 écrans d'urgence spécifiques
        '/police-screen': (context) => const PoliceInterfaceScreen(),
        '/samu-screen': (context) => const SamuInterfaceScreen(),
        '/pompiers-screen': (context) => const PompiersInterfaceScreen(),
        '/europe-screen': (context) => const EuropeInterfaceScreen(),

        // Écrans SOS Alerte
        '/sos-alert-sent': (context) => const SosAlertSentScreen(),
        '/contact-alert': (context) => const ContactAlertScreen(),

        // Module 4 Routes (Fatma & Eya)
        '/activities': (context) => const ActivitiesScreen(),
        '/recommendations': (context) => const RecommendationsScreen(),
        '/journals': (context) => const TravelJournalsScreen(),
        '/favorites': (context) => const FavoritesScreen(),
        '/preferences': (context) => const PreferencesScreen(),
      },
      debugShowCheckedModeBanner: false,
    );
  }
}