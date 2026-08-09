# Cantabile Command Line Tool

This is a command line utility tool for working with Cantabile song and rack files.

Currently it supports:

* Batch remapping of ports from one object/port to another
* Listing all racks in a set of songs/racks
* Batch removal of a linked racks from from songs


## WARNING

Used incorrectly this tool has the potential to completely destroy your Cantabile setup.

Before using you should absolutely ***BACKUP EVERYTHING***.

## Installation

You don't need to install this tool directly however you do need to have Git and NodeJS installed.

### Install Git (Windows)

1. Download the installer

    - Go to [git-scm.com/download/win](https://git-scm.com/download/win)
    - The download should start automatically for the 64-bit version. If not, click the **64-bit Git for Windows Setup** link.

2. Run the installer

    - Double-click the downloaded `.exe` file
    - You may see a Windows permission prompt — click **Yes** to allow it
    - Click **Next** through the setup wizard, accepting the default options unless you have a specific reason to change them
    - Click **Install**, then **Finish**

3. Verify the installation

    Open **Command Prompt** (search for "cmd" in the Start menu) or **PowerShell**, then run:

    ```
    git --version
    ```

    This should print something like `git version 2.x.x.windows.x`

    > **Note:** If you just installed and the command isn't recognized, close and reopen your Command Prompt/PowerShell window — the PATH update sometimes needs a fresh terminal session to take effect.

    ---

### Install Node.js

1. Download the installer

    - Go to [nodejs.org](https://nodejs.org)
    - Click the button for the **LTS** version (recommended for most users — it's the most stable)

2. Run the installer

    - Double-click the downloaded `.msi` file
    - Click **Next** through the setup wizard
    - Accept the license agreement
    - Leave the default install location as-is (unless you have a specific reason to change it)
    - Make sure **"Add to PATH"** is checked (it usually is by default) — this lets you run `node` and `npm` from any command prompt
    - Click **Next**, then **Install**
    - You may see a Windows permission prompt — click **Yes** to allow it

3. Verify the installation

    Open **Command Prompt** (search for "cmd" in the Start menu) or **PowerShell**, then run:

    ```
    node -v
    ```

    This should print something like `v22.x.x`

    Then run:

    ```
    npm -v
    ```

    This should print something like `10.x.x`

    If both commands return version numbers, Node.js and npm are installed correctly.

    > **Note:** If you just installed and the commands aren't recognized, close and reopen your Command Prompt/PowerShell window — the PATH update sometimes needs a fresh terminal session to take effect.

    ---

That's it — you're ready to run `cantabile-tool`

## Usage

Once Node is installed you can run the cantabile-tool using `npx`.  At a command prompt:

1. Backup all your song and rack files before doing anything!
2. Change to directory containing the files you want to process (probably your 
   `Documents/Cantabile` folder:

    ```
    cd %HOMEPATH%\Documents\Cantabile
    ```

3. Run the tool:

    ```
    npx toptensoftware/cantabile-tool <command> <arguments...>
    ```

It is recommend to always:

* Make sure you have a backup in case something goes wrong.
* Use the `--dryrun` flag and review what will happen before running the real update command.

The following commands are available:

* `mapRoutes` - remaps routes from one port to another
* `removeLinkedRack` - removes a linked rack from all processed files
* `listRacks` - lists all referenced racks
* need something else?  [Let me know](https://www.cantabilesoftware.com/contact). Or, write it yourself and send me a PR.

For help on using a command, run with `--help`. eg:

```
npx toptensoftware/cantabile-tool mapRoutes --help
```

## Common Arguments

Most commands support the following arguments:

* `--songs` - recursively includes all .cantabileSong files from the current directory in the list of files to be processed
* `--racks` - recursively includes all .cantabileRack files from the current directory in the list of files to be processed
* `<filepattern>` - the name of a file or files to be processed.  eg: `mysong.cantabileSong` or `*.cantabileSong`
* `--dryrun` - for commands that modified files, this runs the command but doesn't actually write anything back to disk.

## List Racks Command

The `listRacks` command lists all linked and embedded racks in all specified files.

eg: To list all racks used by all songs and racks in the current directory:

```
npx toptensoftware/cantabile-tool listRacks --songs --racks
```


## Remove Linked Rack Command

The `removeLinkedRack` command removes a specified linked rack from all processed files.

eg: To remove all references to linked rack `MyRack.cantabileRack` use this command.

```
npx toptensoftware/cantabile-tool removeLinkedRack --songs --basename:MyRack
```

There are three options for specifying which rack to remove:

* `--basename:<filaname>` - matches any rack where the file name part of the full path matches `<filename>`.
* `--rel:<relativePath>` - only matches racks where the stored relative path exactly matches `<relativePath>`
* `--full:<fullPath>` - only matches racks where the stored full path exactly matches `<fullPath>`

The stored relative and full paths can be inspected using the `listRacks` command.

When using `--basename` the `.cantabileRack` file extension can be omitted.



## Map Routes Command

The `mapRoutes` command can be used to update all routes to or from one port to another.

eg: to remap all routes from the `Onscreen Keyboard` input port to instead use the `OSK` output port of
the global pre-rack:

```
npx toptensoftware/cantabile-tool mapRoutes --songs --racks --from:"InputPortProvider||Onscreen Keyboard" --to:"||PreRack: OSK"
```

eg: to remap all routes to the `Main Speakers` output port to the `MSP` input port of the global post-rack:

```
npx toptensoftware/cantabile-tool mapRoutes --songs --racks --from:"OutputPortProvider||Main Speakers" "--to:||PostRack: MSP"
```

Note: the double quotes around the port names are important otherwise the command shell will interpret the | characters as 
pipe operations.

The format of the `--from` and `--to` port specifier is given as three parts separated by vertical bar `|` characters:

```
<objectKind>|<objectName>|<portName>
```

The supported objectKinds are:

* `InputPortProvider`
* `OutputPortProvider`
* `Plugin`
* `MediaPlayer`
* `RackHost`


All three parts are optional:

* For the `--to` argument, the search will match any route that matches the parts that are specified.

* For the `--from` argument, only the parts specified will be applied as a change.




## License

MIT &copy; 2026 Topten Software - see [LICENSE](./LICENSE) for details.