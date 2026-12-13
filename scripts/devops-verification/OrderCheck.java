class OrderCheck {
    static int configuredMaximum() {
        String raw = System.getenv("ORDER_MAX_UNITS");
        if (raw == null || !raw.matches("[1-9][0-9]?")) {
            throw new IllegalArgumentException("ORDER_MAX_UNITS is missing or invalid");
        }
        return Integer.parseInt(raw);
    }

    static boolean canPlace(int quantity, int maximum) {
        return quantity > 0 && quantity <= maximum;
    }

    public static void main(String[] args) {
        try {
            int maximum = configuredMaximum();
            System.out.println(canPlace(Integer.parseInt(args[0]), maximum) ? "ORDER_ACCEPTED" : "ORDER_REFUSED");
        } catch (IllegalArgumentException err) {
            System.err.println("Invalid order settings or input");
            System.exit(2);
        }
    }
}
