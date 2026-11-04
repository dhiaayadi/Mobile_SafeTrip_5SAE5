import java.sql.*;
public class CheckDB {
    public static void main(String[] args) throws Exception {
        Connection conn = DriverManager.getConnection("jdbc:sqlite:C:/Users/hp/Desktop/safe_trip_backend/safetrip.db");
        ResultSet rs = conn.getMetaData().getTables(null, null, "%", new String[]{"TABLE"});
        System.out.println("=== Tables dans safetrip.db ===");
        while (rs.next()) {
            String tableName = rs.getString("TABLE_NAME");
            System.out.println("Table: " + tableName);
            ResultSet cols = conn.getMetaData().getColumns(null, null, tableName, "%");
            while (cols.next()) {
                System.out.println("  - " + cols.getString("COLUMN_NAME") + " (" + cols.getString("TYPE_NAME") + ")");
            }
        }
        conn.close();
    }
}
