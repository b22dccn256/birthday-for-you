const node = document.getElementById("seed");
module.exports = JSON.parse(node.textContent);
node.remove();
