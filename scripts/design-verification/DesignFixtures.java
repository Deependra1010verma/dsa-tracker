import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

class DesignFixtures {
    interface Gateway {
        String charge(int units);
    }

    static final class FakeGateway implements Gateway {
        private final String outcome;
        private int calls;

        FakeGateway(boolean approve) {
            outcome = approve ? "Approved" : "Declined";
        }

        public String charge(int units) {
            require(units == 5, "A different payment amount reached the adapter");
            calls++;
            return outcome;
        }
    }

    record Checkout(Map<String, Gateway> gateways) {
        String charge(String method, int units) {
            Gateway gateway = gateways.get(method);
            return gateway == null ? "Unsupported method" : gateway.charge(units);
        }
    }

    static String fixedCheckout(String method, int units, Gateway card, Gateway wallet) {
        return switch (method) {
            case "card" -> card.charge(units);
            case "wallet" -> wallet.charge(units);
            default -> "Unsupported method";
        };
    }

    record Bay(String id, String kind) {}
    record Ticket(String plate, Bay bay, boolean active) {}

    static final class Lot {
        private final List<Bay> bays;
        private final Map<Integer, Ticket> tickets = new HashMap<>();
        private int nextTicket = 1;

        Lot(List<Bay> bays) {
            this.bays = List.copyOf(bays);
        }

        private static int size(String kind) {
            return switch (kind) {
                case "bike" -> 1;
                case "compact" -> 2;
                case "van" -> 3;
                default -> 99;
            };
        }

        synchronized String enter(String plate, String kind, boolean smallest) {
            if (plate.isBlank() || size(kind) == 99) return "Invalid vehicle";
            var active = tickets.values().stream().filter(Ticket::active).toList();
            if (active.stream().anyMatch(ticket -> ticket.plate().equals(plate))) return "Vehicle already parked";
            var eligible = new ArrayList<Bay>();
            for (Bay bay : bays) {
                if (size(bay.kind()) >= size(kind) && active.stream().noneMatch(ticket -> ticket.bay().equals(bay))) {
                    eligible.add(bay);
                }
            }
            if (eligible.isEmpty()) return "No compatible bay";
            if (smallest) eligible.sort((a,b) -> Integer.compare(size(a.kind()), size(b.kind())));
            Bay selected = eligible.getFirst();
            tickets.put(nextTicket++, new Ticket(plate, selected, true));
            return "Allocated " + selected.id();
        }

        synchronized String exit(int id, int minutes, boolean hourly) {
            Ticket ticket = tickets.get(id);
            if (ticket == null) return "Unknown ticket";
            if (!ticket.active()) return "Ticket already closed";
            if (minutes <= 0) return "Invalid duration";
            tickets.put(id, new Ticket(ticket.plate(), ticket.bay(), false));
            int charge = hourly ? 3 * Math.ceilDiv(minutes, 60) : 5;
            return "Released " + ticket.bay().id() + " · " + charge + " credits";
        }

        synchronized String occupancy() {
            var occupants = new ArrayList<String>();
            for (Bay bay : bays) {
                occupants.add(tickets.values().stream()
                    .filter(ticket -> ticket.active() && ticket.bay().equals(bay))
                    .map(Ticket::plate).findFirst().orElse("Free"));
            }
            return String.join(",", occupants);
        }
    }

    static void require(boolean value, String failure) {
        if (!value) throw new AssertionError(failure);
    }

    static void paymentCases() {
        for (String dispatch : List.of("switch", "registry")) {
            for (String method : List.of("card", "wallet", "voucher")) {
                for (boolean vouchers : List.of(false, true)) {
                    for (boolean approve : List.of(false, true)) {
                        var card = new FakeGateway(approve);
                        var wallet = new FakeGateway(approve);
                        var voucher = new FakeGateway(approve);
                        Map<String, Gateway> gateways = new HashMap<>(Map.of("card", card, "wallet", wallet));
                        if (vouchers) gateways.put("voucher", voucher);
                        var outcome = dispatch.equals("switch") ? fixedCheckout(method, 5, card, wallet)
                            : new Checkout(Map.copyOf(gateways)).charge(method, 5);
                        var calls = card.calls + wallet.calls + voucher.calls;
                        if (calls > 0) {
                            require(switch (method) {
                                case "card" -> card.calls == 1;
                                case "wallet" -> wallet.calls == 1;
                                default -> voucher.calls == 1;
                            }, "Incorrect gateway selected");
                        }
                        System.out.printf("pay|%s|%s|%s|%s|%s|%d%n", dispatch, method, vouchers, approve, outcome, calls);
                    }
                }
            }
        }
    }

    static void parkingCases() {
        var bays = List.of(new Bay("A", "van"), new Bay("B", "compact"), new Bay("C", "bike"));
        for (boolean smallest : List.of(false, true)) {
            for (boolean hourly : List.of(false, true)) {
                var lot = new Lot(bays);
                var actions = List.<java.util.function.Supplier<String>>of(
                    () -> lot.enter("CAR-1", "compact", smallest),
                    () -> lot.enter("VAN-1", "van", smallest),
                    () -> lot.exit(1, 75, hourly),
                    () -> lot.enter("CAR-2", "compact", smallest),
                    () -> lot.exit(1, 75, hourly)
                );
                for (int i = 0; i < actions.size(); i++) {
                    System.out.printf("park|%s|%s|%d|%s|%s%n", smallest, hourly, i, actions.get(i).get(), lot.occupancy());
                }
            }
        }
        var lot = new Lot(bays);
        require(lot.enter("", "bike", true).equals("Invalid vehicle"), "Invalid plate took a bay");
        require(lot.enter("BIKE", "bike", true).equals("Allocated C"), "Bike bay remained available");
        require(lot.enter("BIKE", "bike", true).equals("Vehicle already parked"), "Duplicate vehicle took a bay");
        require(lot.exit(1, 0, true).equals("Invalid duration"), "Invalid duration closed ticket");
        require(lot.occupancy().equals("Free,Free,BIKE"), "Invalid operation changed occupancy");
        require(lot.exit(99, 30, false).equals("Unknown ticket"), "Unknown ticket was accepted");
    }

    static void overlap() throws Exception {
        try (var executor = Executors.newFixedThreadPool(2)) {
            for (int i = 0; i < 16; i++) {
                var lot = new Lot(List.of(new Bay("A", "van")));
                var ready = new CountDownLatch(2);
                var start = new CountDownLatch(1);
                var first = executor.submit(() -> {
                    ready.countDown();
                    require(start.await(3, TimeUnit.SECONDS), "Missing start signal");
                    return lot.enter("V1", "van", true);
                });
                var second = executor.submit(() -> {
                    ready.countDown();
                    require(start.await(3, TimeUnit.SECONDS), "Missing start signal");
                    return lot.enter("V2", "van", true);
                });
                require(ready.await(3, TimeUnit.SECONDS), "Workers did not reach the boundary");
                start.countDown();
                require(List.of(first.get(3, TimeUnit.SECONDS), second.get(3, TimeUnit.SECONDS)).stream()
                    .sorted().toList().equals(List.of("Allocated A", "No compatible bay")), "Capacity invariant broken");
                require(lot.exit(1, 60, true).equals("Released A · 3 credits"), "One-hour boundary wrong");
                require(lot.occupancy().equals("Free"), "Active capacity was not released");
            }
        }
    }

    public static void main(String[] args) throws Exception {
        require(Runtime.version().feature() == 21, "The verifier requires JDK 21");
        paymentCases();
        parkingCases();
        overlap();
        System.out.println("checked|24|20|6|16");
    }
}
