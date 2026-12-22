using UnrealBuildTool;
using System.Collections.Generic;

public class FC28EditorTarget : TargetRules
{
    public FC28EditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("FC28");
    }
}
