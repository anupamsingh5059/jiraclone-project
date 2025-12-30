const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");
const { templateMap } = require("./templateMap");

exports.renderEmailTemplate = async (type, data) => {
  const config = templateMap[type];
  if (!config) throw new Error(`Unknown email type: ${type}`);

  const filePath = path.join(__dirname, "templates", config.template);
  const source = fs.readFileSync(filePath, "utf8");

  const template = Handlebars.compile(source);
  const html = template(data);

  return {
    subject: config.subject(data),
    html,
  };
};
