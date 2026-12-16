import java.util.*;
import java.util.function.Supplier;

// Fixed author fixtures only. No input or learner code.
class TheoryFlow {
    static int calls, built, ran;
    static int price(boolean down) {
        calls++;
        if (down) throw new IllegalStateException();
        return 95;
    }
    static Supplier<String> make() {
        built++;
        return () -> { ran++; return "miss"; };
    }
    static class Parcel {
        private final int units;
        Parcel(int n) {
            if (n <= 0) throw new IllegalArgumentException();
            units = n;
        }
    }
    static class Base {
        final int observed = label();
        int label() { return -1; }
    }
    static class Child extends Base {
        int level = 9;
        int label() { return level; }
    }
    static class Wallet {
        private int balance = 5;
        int getBalance() { return balance; }
        boolean spend(int n) {
            if (n <= 0 || n > balance) return false;
            balance -= n;
            return true;
        }
        void setBalance(int n) { balance = n; }
    }
    static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    public static void main(String[] args) {
        for (boolean empty : List.of(false,true))
            for (boolean eager : List.of(false,true))
                for (boolean down : List.of(false,true)) {
                    var p = empty ? Optional.<Integer>empty() : Optional.of(80);
                    calls = 0;
                    boolean required = empty || eager;
                    try {
                        int bill = eager ? p.orElse(price(down)) : p.orElseGet(() -> price(down));
                        check(!(required && down) && bill == (empty ? 95 : 80));
                    } catch (IllegalStateException ex) { check(required && down); }
                    check(calls == (required ? 1 : 0));
                }
        check(Optional.of("hit").orElseGet(make()).equals("hit") && built == 1 && ran == 0);
        for (int min : List.of(2,5,8,10)) {
            var sizes = List.of(2,7,9);
            check(sizes.stream().filter(n->n>=min).findFirst().orElse(-1) ==
                switch(min) { case 2 -> 2; case 5 -> 7; case 8 -> 9; default -> -1; });
            check(sizes.stream().limit(1).filter(n->n>=min).findFirst().orElse(-1) == (min == 2 ? 2 : -1));
        }
        check(List.of(5,2,4).stream().limit(1).filter(n->n%2==0).findFirst().isEmpty());
        List.of(3,7,9).stream().map(n->12/(n-7));
        for (var original : Arrays.asList(null,new Parcel(6))) {
            for (int n : List.of(0,-1,3)) {
                Parcel p = original;
                try { p = new Parcel(n); check(n == 3 && p.units == 3); }
                catch (IllegalArgumentException e) { check(n <= 0 && p == original); }
            }
        }
        check(new Child().observed == 0);
        Wallet unsafe = new Wallet();
        unsafe.setBalance(unsafe.getBalance()-8);
        check(unsafe.balance == -3);
        Wallet safe = new Wallet();
        check(!safe.spend(8) && !safe.spend(-2) && !safe.spend(0) && safe.balance == 5);
        check(safe.spend(3) && !safe.spend(3) && safe.balance == 2);
        System.out.println("Optional, streams, construction and wallet fixtures passed");
    }
}
