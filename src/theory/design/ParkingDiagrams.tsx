export function ParkingDiagrams() {
  return <div className="design-uml">
    <figure>
      <figcaption>Class diagram · ownership and multiplicity</figcaption>
      <dl className="design-classboxes">
        <div><dt>ParkingLot</dt><dd>+ enter(vehicle)</dd><dd>+ exit(ticketId)</dd></div>
        <div><dt>Bay</dt><dd>id · kind</dd><dd>One lot owns 1..* bays</dd></div>
        <div><dt>Ticket</dt><dd>plate · bay · active</dd><dd>Each bay has 0..1 active tickets</dd></div>
      </dl>
    </figure>
    <figure>
      <figcaption>Sequence diagram · one entry attempt</figcaption>
      <table>
        <thead><tr><th scope="col">Step</th><th scope="col">Entry desk</th><th scope="col">Parking lot</th><th scope="col">Allocation policy</th></tr></thead>
        <tbody>
          <tr><th scope="row">1</th><td>Send entry</td><td>Check ticket state</td><td>—</td></tr>
          <tr><th scope="row">2</th><td>Wait</td><td>Request a bay</td><td>Return candidate</td></tr>
          <tr><th scope="row">3</th><td>Receive result</td><td>Record ticket or refuse</td><td>—</td></tr>
        </tbody>
      </table>
    </figure>
  </div>;
}
