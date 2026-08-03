#!/usr/bin/env node

import path from 'path';
import fs from "node:fs";
import { fileURLToPath } from 'url';

import { clargs, showPackageVersion, showArgs  } from "@toptensoftware/clargs";


const __dirname = path.dirname(fileURLToPath(import.meta.url));
let cliname = "cantabile-tool";

// Main entry point
function main()
{
    let args = clargs(); 
    while (args.next())
    {
        switch (args.name)
        {
            case null:
                let cmd = args.readValue().toLowerCase()
                switch (cmd)
                {
                    case "maproutes":
                        return mapRoutesCommand(args);

                    case "listracks":
                        return listRacksCommand(args);

                    case "removelinkedrack":
                        return removeLinkedRackCommand(args);

                }
                throw new Error(`unknown command ${cmd}`);

            case "help":
                showPackageVersion(path.join(__dirname, "..", "package.json"));
                console.log(`\nUsage: ${cliname} <command> [args]\n`)
                showArgs({
                    "<command>": `command to invoke
 mapRoutes - update all matching routes
 listRacks - list racks in specified files
 removeLinkedRack - remove a linked rack from all songs
 `,
                    "--help": "show this help",
                    "--version": "show version info"
                });
                process.exit();
                break;

            case "version":
                showPackageVersion(path.join(__dirname, "..", "package.json"));
                process.exit();
                break;

            default:
                throw new Error(`unknown command line arg: ${args.name}`);
        }
    }
}

let rackBaseFiles = [];
let dryRun = false;

// Add a pattern of files to the list of files to be processed
function addRackBaseFiles(pattern)
{
    // Find files
    let files = fs.globSync(pattern)

    // Add to list
    rackBaseFiles.push(...files)
}


let commonArgs = {
    "--songs": "recursively process all song files in current directory",
    "--racks": "recursively process all rack files in current directory",
    "<filepattern>": "a file pattern of other file names to process",
    "--dryrun": "don't save the updated files (test run)",
}

// Process arguments common to all commands
function commonArg(args)
{
    switch (args.name)
    {
        case "songs":
            addRackBaseFiles("./**/*.cantabileSong");
            return true;

        case "racks":
            addRackBaseFiles("./**/*.cantabileRack");
            return true;

        case "dryrun":
            dryRun = args.readBoolValue();
            return true;

        case null:
            addRackBaseFiles(args.readValue())
            return true;
    }
    return false;
}

// Port specifiers are declared as three parts separated by |.
// <objectKind>|<objectName>|<portName>
// All parts are optional but the vbars must be included
function parsePortSpec(port)
{
    // Split it
    let parts = port.split("|");

    // Check it
    if (parts.length != 3)
        throw new Error(`Invalid port name '${port}', must consist of three parts separated by '|'`);

    // Unpack it
    return {
        objectKind: parts[0] || null,
        objectName: parts[1] || null,
        portName: parts[2] || null,
    }
}

// Check if a port name matches a specified query
function doesPortSpecMatch(portSpec, objectKind, objectName, portName)
{
    // Only chek the fields that were specified
    if (portSpec.objectKind != null && portSpec.objectKind != objectKind)
        return false;
    if (portSpec.objectName != null && portSpec.objectName != objectName)
        return false;
    if (portSpec.portName != null && portSpec.portName != portName)
        return false;
    return true;
}

// Command to remap routes from one port to another 
function mapRoutesCommand(args)
{
    let from;
    let to;

    // Process args
    while (args.next())
    {
        if (commonArg(args))
            continue;

        switch (args.name)
        {
            case "help":
                console.log(`\nUsage: ${cliname} mapRoutes [args]\n`)
                showArgs(Object.assign({
                    "--from:<portspec>": "the port to replace, specified as '<objectKind>|<objectName>|<portName>'",
                    "--to:<portspec>": "the replacement port, specified as '<objectKind>|<objectName>|<portName>'",
                }, commonArgs));
                process.exit();
                break;

            case "from":
                from = args.readValue();
                break;
            
            case "to":
                to = args.readValue();
                break;

            default:
                throw new Error(`unknown command line arg: ${args.name}`);
        }
    }

    // Parse from/to port names
    if (!from)
        throw new Error("--from not specified");
    if (!to)
        throw new Error("--to not specified");
    from = parsePortSpec(from);
    to = parsePortSpec(to);

    // Process files
    for (let f of rackBaseFiles)
    {
        // Load the file
        console.log(`${f}:`);
        let rb = JSON.parse(fs.readFileSync(f, "utf8"));

        // Helper to get the name of a state from its id
        function nameOfState(id)
        {
            return rb.states[id]?.name ?? `unknown state #${id}`;
        }

        let routeIndex = 0;
        let modified = false;

        // Process all objects
        for (let o of rb.objects)
        {
            // Process all routes
            for (let r of o.routes)
            {
                // Map the route itself
                mapItem(r, "");

                // Also map all the route's saved states
                Object.keys(r.stateManager.states).forEach(k => {
                    let s = r.stateManager.states[k];
                    mapItem(s, ` state ${nameOfState(k)}`);
                });

                // Helper to map a routes and saved route states
                function mapItem(item, state)
                {
                    // Remap source port
                    if (doesPortSpecMatch(from, o.kind, o.name, item.sourcePort))
                    {
                        // We can't move routes from their source object...
                        if ((to.objectKind && to.objectKind != from.objectKind) ||
                            (to.objectName && to.objectName != from.objectName))
                            throw new Error(`Can't routes sources  between objects (${o.objectKind}|${o.objectName} to ${to.objectKind}|${to.objectName})`);

                        // Remap it
                        let old = item.sourcePort;
                        item.sourcePort = to.portName;

                        // Log it
                        console.log(` - updated route #${routeIndex}${state} source port from '${o.kind}|${o.name}|${old}' to '${o.kind}|${o.name}|${to.portName}'`);
                        modified = true;
                    }

                    // Remap target port
                    if (doesPortSpecMatch(from, item.targetKind, item.targetName, item.targetPort))
                    {
                        // Remember how it was for logging
                        let old = {
                            targetKind: item.targetKind,
                            targetName: item.targetName,
                            targetPort: item.targetPort,
                        }

                        // Update it
                        if (to.objectKind)
                            item.targetKind = to.objectKind;
                        if (to.objectName)
                            item.targetName = to.objectName;
                        if (to.portName)
                            item.targetPort = to.portName;

                        // Log it
                        console.log(` - updated route #${routeIndex}${state} target port from '${old.targetKind}|${old.targetName}|${old.targetPort}' to ''${item.targetKind}|${item.targetName}|${item.targetPort}''`);
                        modified = true;
                    }
                }

                routeIndex++;
            }
        }

        // If modified and not a dry run then write the file
        if (modified )
        {
            if (!dryRun)
                fs.writeFileSync(f, JSON.stringify(rb, null, 4), "utf8");
        }
        else
        {
            console.log(" - no changes");
        }
    }
}

function listRacksCommand(args)
{
    while (args.next())
    {
        if (commonArg(args))
            continue;

        switch (args)
        {
            case "help":
                console.log(`\nUsage: ${cliname} listRacks [args]\n`)
                showArgs(Object.assign({
                }, commonArgs));
                process.exit();
                break;
        }
    }

    // Process files
    for (let f of rackBaseFiles)
    {
        // Load the file
        console.log(`${f}:`);
        let rb = JSON.parse(fs.readFileSync(f, "utf8"));

        for (let rh of rb.objects.filter(x => x.kind == "RackHost"))
        {
            if (rh.RackFile == null)
            {
                console.log(` - ${rh.name}: <embedded>`)
            }
            else
            {
                console.log(` - ${rh.name}: ${rh.RackFileRelative}`)
                console.log(`   - file: ${rh.RackFile}`)
            }
        }
    }
}

function removeLinkedRackCommand(args)
{
    let full;
    let rel;
    let basename;
    while (args.next())
    {
        if (commonArg(args))
            continue;

        switch (args.name)
        {
            case "help":
                console.log(`\nUsage: ${cliname} removeLinkedRack [args]\n`)
                showArgs(Object.assign({
                    "--rack:<fullpath>": "the full path of the rack to remove",
                    "--rel:<relativepath>": "the relative path of the rack to remove",
                    "--basename:<basename>": "the filename only part of the rack to remove",
                }, commonArgs));
                process.exit();
                break;

            case "full":
                full = args.readValue();
                break;

            case "rel":
                rel = args.readValue();
                break;

            case "basename":
                basename = args.readValue();
                break;
        }
    }

    if (!rel && !full && !basename)
        throw new Error("Neither --full, --rel or --basename specified")

    if (basename && !basename.toLowerCase().endsWith(".cantabilerack"))
        basename += ".cantabileRack";
        

    // Process files
    for (let f of rackBaseFiles)
    {
        // Load the file
        console.log(`${f}:`);
        let rb = JSON.parse(fs.readFileSync(f, "utf8"));

        let modified = false;
        for (let i=0; i<rb.objects.length; i++)
        {
            // Get the object
            let o = rb.objects[i];

            // Ignore if not a rack host?
            if (o.kind != "RackHost")
                continue;

            // Ignore embedded racks
            if (o.RackFile == null)
                continue;

            // Remove?
            if ((full && o.RackFile == full) ||
                (rel && o.RackFileRelative == rel) ||
                (basename && path.basename(o.RackFile) == basename))
            {
                // Remove it
                modified = true;
                rb.objects.splice(i, 1);
                i--;

                console.log(` - removed rack ${o.name} (${o.RackFile})`)
            }
        }

        // If modified and not a dry run then write the file
        if (modified )
        {
            if (!dryRun)
                fs.writeFileSync(f, JSON.stringify(rb, null, 4), "utf8");
        }
        else
        {
            console.log(" - no changes");
        }

    }

}


 main();