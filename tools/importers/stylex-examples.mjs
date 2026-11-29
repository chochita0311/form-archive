import fs from "node:fs";
import path from "node:path";
import { transformSync } from "@babel/core";
import presetTypescript from "@babel/preset-typescript";
import stylexPlugin from "@stylexjs/babel-plugin";
const directory=process.argv[2], inventory=JSON.parse(fs.readFileSync(path.join(directory,"stylex-precompile-evidence.json")));
const result={};
for(const input of Object.values(inventory.checkedInputs)){
  const output=transformSync(input.preparedInput,{filename:path.resolve(input.filename),babelrc:false,configFile:false,presets:[[presetTypescript,inventory.options.typeScriptPreset]],plugins:[[stylexPlugin,inventory.options.stylexPlugin]],parserOpts:inventory.options.parserOpts});
  if(!output.code.includes("stylex-inject")||output.code.includes("stylex.create("))throw Error("StyleX compilation failed "+input.filename);
  result[input.sourceKey]={code:output.code,eligibleWithCurrentPackages:true};
}
fs.writeFileSync(path.join(directory,"compiled-hooks.json"),JSON.stringify(result));
