const { xml, Component, whenReady } = owl;

const { Spreadsheet, Model } = o_spreadsheet;

class Demo extends Component {
  setup() {
    this.createModel();
  }

  createModel() {
    const startingSpreadsheet = {
      sheets: [
        {
          colNumber: 26,
          rowNumber: 2000,
          cells: {
            A1: "hello 👋",
            A2: "I am a cell",
            A3: "I behave like in other spreadsheet applications",
            A4: "I can contain formulas like =SUM(D1:D3) ------->",
            D4: "=SUM(D1:D3)",
            D1: "1",
            D2: "2",
            D3: "3",
          },
        },
      ],
    };

    this.model = new Model(startingSpreadsheet, {
      mode: "normal",
    });
    o_spreadsheet.__DEBUG__ = o_spreadsheet.__DEBUG__ || {};
    o_spreadsheet.__DEBUG__.model = this.model;
  }
}

Demo.template = xml`
<div class="vw-100 vh-100">
  <Spreadsheet model="model"/>
</div>
`;
Demo.components = { Spreadsheet };
Demo.props = {};

async function setup() {
  const templates = await (await fetch("../build/o_spreadsheet.xml")).text();

  const rootApp = new owl.App(Demo, { dev: true, warnIfNoStaticProps: true });
  rootApp.addTemplates(templates);
  rootApp.mount(document.body);
}

whenReady(setup);
